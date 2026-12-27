<?php
/**
 * Plugin Name: Checkout Watch Monitor
 * Plugin URI: https://marketbrief247-pixel.github.io/checkout-watch/
 * Description: Read-only storefront & WooCommerce checkout diagnostic that catches HTTP errors, insecure mixed-content forms, disabled submit buttons, and wc-ajax issues without creating orders or processing payments.
 * Version: 0.1.0
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * Author: MarketBrief Dev
 * Author URI: https://github.com/marketbrief247-pixel
 * License: GPLv2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: checkout-watch-monitor
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'CHECKOUT_WATCH_MONITOR_VERSION', '0.1.0' );
define( 'CHECKOUT_WATCH_PRO_URL', 'https://buy.polar.sh/polar_cl_p4S8EhBUNL6CvAt7fwy5JRuJvUCJdcZviPU9501dIMQ' );
define( 'CHECKOUT_WATCH_DOCS_URL', 'https://marketbrief247-pixel.github.io/checkout-watch/' );

add_action( 'admin_menu', 'chkwm_register_admin_page' );

/**
 * Register Tools -> Checkout Watch admin page.
 */
function chkwm_register_admin_page() {
	add_management_page(
		__( 'Checkout Watch Monitor', 'checkout-watch-monitor' ),
		__( 'Checkout Watch', 'checkout-watch-monitor' ),
		'manage_options',
		'checkout-watch-monitor',
		'chkwm_render_admin_page'
	);
}

/**
 * Run a single read-only HTTP diagnostic against a local storefront URL.
 *
 * @param string $label Page label.
 * @param string $url   Full URL on this WordPress site.
 * @return array<string, mixed>
 */
function chkwm_probe_url( $label, $url ) {
	$started  = microtime( true );
	$response = wp_safe_remote_get(
		$url,
		array(
			'timeout'     => 10,
			'redirection' => 3,
			'sslverify'   => true,
			'user-agent'  => 'CheckoutWatchMonitor/' . CHECKOUT_WATCH_MONITOR_VERSION,
		)
	);
	$elapsed_ms = (int) round( ( microtime( true ) - $started ) * 1000 );

	if ( is_wp_error( $response ) ) {
		return array(
			'label'      => $label,
			'url'        => $url,
			'status'     => 0,
			'load_ms'    => $elapsed_ms,
			'severity'   => 'CRITICAL',
			'detail'     => $response->get_error_message(),
		);
	}

	$code = (int) wp_remote_retrieve_response_code( $response );
	$body = (string) wp_remote_retrieve_body( $response );

	$issues = array();
	$sev    = 'PASS';

	if ( $code >= 400 || 0 === $code ) {
		$sev = 'CRITICAL';
		/* translators: %d: HTTP status code returned by the storefront page. */
		$issues[] = sprintf( __( 'HTTP %d returned.', 'checkout-watch-monitor' ), $code );
	}

	if ( 0 === stripos( $url, 'https://' ) && preg_match( '/<form[^>]+action=["\']http:\/\//i', $body ) ) {
		$sev      = 'CRITICAL' === $sev ? 'CRITICAL' : 'HIGH';
		$issues[] = __( 'Mixed-content form detected (HTTPS page submits form over insecure http://).', 'checkout-watch-monitor' );
	}

	if ( preg_match( '/<button[^>]+(place_order|checkout)[^>]+disabled/i', $body ) ) {
		$sev      = 'CRITICAL' === $sev ? 'CRITICAL' : 'WARN';
		$issues[] = __( 'Checkout submit button appears disabled in initial HTML.', 'checkout-watch-monitor' );
	}

	if ( $elapsed_ms > 3500 ) {
		$sev = ( 'PASS' === $sev ) ? 'WARN' : $sev;
		/* translators: %d: response latency in milliseconds. */
		$issues[] = sprintf( __( 'Slow response time: %d ms (> 3500 ms threshold).', 'checkout-watch-monitor' ), $elapsed_ms );
	}

	return array(
		'label'    => $label,
		'url'      => $url,
		'status'   => $code,
		'load_ms'  => $elapsed_ms,
		'severity' => $sev,
		'detail'   => empty( $issues ) ? __( 'OK — no silent issues detected.', 'checkout-watch-monitor' ) : implode( ' ', $issues ),
	);
}

/**
 * Collect read-only storefront diagnostic checks.
 *
 * @return array<int, array<string, mixed>>
 */
function chkwm_run_diagnostics() {
	$home = home_url( '/' );
	$cart = function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'cart' ) : home_url( '/cart/' );
	$chk  = function_exists( 'wc_get_page_permalink' ) ? wc_get_page_permalink( 'checkout' ) : home_url( '/checkout/' );

	$results = array();

	$https_ok = ( 0 === stripos( $home, 'https://' ) );
	$results[] = array(
		'label'    => __( 'HTTPS Enforcement', 'checkout-watch-monitor' ),
		'url'      => $home,
		'status'   => $https_ok ? 200 : 0,
		'load_ms'  => 0,
		'severity' => $https_ok ? 'PASS' : 'HIGH',
		'detail'   => $https_ok ? __( 'Store home URL uses HTTPS.', 'checkout-watch-monitor' ) : __( 'Store home URL is not HTTPS.', 'checkout-watch-monitor' ),
	);

	$results[] = chkwm_probe_url( 'Storefront Home', $home );

	if ( ! empty( $cart ) ) {
		$results[] = chkwm_probe_url( 'Cart Page', $cart );
	}
	if ( ! empty( $chk ) ) {
		$results[] = chkwm_probe_url( 'Checkout Page', $chk );
	}

	if ( class_exists( 'WooCommerce' ) ) {
		$ajax_url  = add_query_arg( 'wc-ajax', 'get_refreshed_fragments', $home );
		$results[] = chkwm_probe_url( 'WooCommerce wc-ajax', $ajax_url );
	}

	return $results;
}

/**
 * Render Tools -> Checkout Watch admin UI.
 */
function chkwm_render_admin_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'You do not have sufficient permissions to access this page.', 'checkout-watch-monitor' ) );
	}

	$results = array();
	if ( isset( $_POST['chkwm_run_check'] ) ) {
		check_admin_referer( 'chkwm_run_diagnostic', 'chkwm_nonce' );
		$results = chkwm_run_diagnostics();
	}
	?>
	<div class="wrap">
		<h1><?php echo esc_html__( 'Checkout Watch Monitor', 'checkout-watch-monitor' ); ?></h1>
		<p><?php echo esc_html__( 'Run a safe, read-only storefront diagnostic to detect HTTP errors, mixed-content forms, disabled checkout buttons, and slow wc-ajax responses. Never creates orders or processes payments, and sends zero telemetry.', 'checkout-watch-monitor' ); ?></p>

		<form method="post">
			<?php wp_nonce_field( 'chkwm_run_diagnostic', 'chkwm_nonce' ); ?>
			<p>
				<button type="submit" name="chkwm_run_check" value="1" class="button button-primary">
					<?php echo esc_html__( 'Run Read-Only Diagnostic Now', 'checkout-watch-monitor' ); ?>
				</button>
			</p>
		</form>

		<?php if ( ! empty( $results ) ) : ?>
			<table class="widefat striped" style="max-width: 960px; margin-top: 16px;">
				<thead>
					<tr>
						<th><?php echo esc_html__( 'Check', 'checkout-watch-monitor' ); ?></th>
						<th><?php echo esc_html__( 'Status', 'checkout-watch-monitor' ); ?></th>
						<th><?php echo esc_html__( 'HTTP', 'checkout-watch-monitor' ); ?></th>
						<th><?php echo esc_html__( 'Latency', 'checkout-watch-monitor' ); ?></th>
						<th><?php echo esc_html__( 'Finding', 'checkout-watch-monitor' ); ?></th>
					</tr>
				</thead>
				<tbody>
					<?php foreach ( $results as $row ) : ?>
						<tr>
							<td>
								<strong><?php echo esc_html( $row['label'] ); ?></strong><br />
								<code><?php echo esc_url( $row['url'] ); ?></code>
							</td>
							<td><strong><?php echo esc_html( $row['severity'] ); ?></strong></td>
							<td><?php echo esc_html( (string) $row['status'] ); ?></td>
							<td><?php echo esc_html( (string) $row['load_ms'] . ' ms' ); ?></td>
							<td><?php echo esc_html( $row['detail'] ); ?></td>
						</tr>
					<?php endforeach; ?>
				</tbody>
			</table>
		<?php endif; ?>

		<div class="card" style="max-width: 960px; margin-top: 20px; padding: 14px 18px;">
			<h2><?php echo esc_html__( 'Need Off-Site Hourly Alerts?', 'checkout-watch-monitor' ); ?></h2>
			<p><?php echo esc_html__( 'This plugin runs manual local checks on demand. If your entire store goes down or you want automated hourly checks from outside your server with Slack/Discord alerts, upgrade to Checkout Watch Pro ($19/mo, cancel anytime).', 'checkout-watch-monitor' ); ?></p>
			<p>
				<a href="<?php echo esc_url( CHECKOUT_WATCH_PRO_URL ); ?>" target="_blank" rel="noopener noreferrer" class="button button-secondary">
					<?php echo esc_html__( 'Start Checkout Watch Pro ($19/mo)', 'checkout-watch-monitor' ); ?>
				</a>
				<a href="<?php echo esc_url( CHECKOUT_WATCH_DOCS_URL ); ?>" target="_blank" rel="noopener noreferrer" class="button button-link">
					<?php echo esc_html__( 'View Live Sample Report', 'checkout-watch-monitor' ); ?>
				</a>
			</p>
		</div>
	</div>
	<?php
}
