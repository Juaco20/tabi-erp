<?php
/**
 * Plugin Name: Tabi ERP
 * Description: Gestión de Tabi Coffee: pedidos de WooCommerce en tiempo real, envíos, documentos, gastos, IVA y calendario de eventos.
 * Version: 1.3.0
 * Plugin URI: https://github.com/Juaco20/tabi-erp
 * Update URI: https://github.com/Juaco20/tabi-erp
 * Author: Tabi Coffee
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * WC requires at least: 7.0
 * Text Domain: tabi-erp
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'TABI_ERP_VERSION', '1.3.0' );
define( 'TABI_ERP_UPDATE_URL', 'https://raw.githubusercontent.com/Juaco20/tabi-erp/main/update.json' );
define( 'TABI_ERP_DB_VERSION', '1' );

/* ------------------------------------------------------------------ */
/* Instalación: una tabla para gastos, eventos, pagos de IVA y pedidos  */
/* que no vienen de la web (WhatsApp, Instagram, eventos, etc.)          */
/* ------------------------------------------------------------------ */
function tabi_erp_table() {
	global $wpdb;
	return $wpdb->prefix . 'tabi_erp_items';
}

function tabi_erp_install() {
	global $wpdb;
	$table   = tabi_erp_table();
	$charset = $wpdb->get_charset_collate();
	require_once ABSPATH . 'wp-admin/includes/upgrade.php';
	dbDelta(
		"CREATE TABLE $table (
		id varchar(40) NOT NULL,
		col varchar(20) NOT NULL,
		data longtext NOT NULL,
		upd bigint(20) unsigned NOT NULL DEFAULT 0,
		PRIMARY KEY  (id),
		KEY col (col)
		) $charset;"
	);
	update_option( 'tabi_erp_db_version', TABI_ERP_DB_VERSION );
}
register_activation_hook( __FILE__, 'tabi_erp_install' );

add_action(
	'plugins_loaded',
	function () {
		if ( get_option( 'tabi_erp_db_version' ) !== TABI_ERP_DB_VERSION ) {
			tabi_erp_install();
		}
	}
);

// Compatible con el almacenamiento de pedidos de alto rendimiento (HPOS) de WooCommerce.
add_action(
	'before_woocommerce_init',
	function () {
		if ( class_exists( '\Automattic\WooCommerce\Utilities\FeaturesUtil' ) ) {
			\Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'custom_order_tables', __FILE__, true );
		}
	}
);

/* ------------------------------------------------------------------ */
/* Actualizaciones automáticas desde GitHub (Juaco20/tabi-erp)          */
/* ------------------------------------------------------------------ */
function tabi_erp_remote_info( $force = false ) {
	$c = get_site_transient( 'tabi_erp_remote' );
	if ( ! $force && is_array( $c ) ) {
		return $c;
	}
	$r = wp_remote_get( TABI_ERP_UPDATE_URL . '?t=' . time(), array( 'timeout' => 10 ) );
	if ( is_wp_error( $r ) || 200 !== (int) wp_remote_retrieve_response_code( $r ) ) {
		return null;
	}
	$j = json_decode( wp_remote_retrieve_body( $r ), true );
	if ( ! is_array( $j ) || empty( $j['version'] ) || empty( $j['download_url'] ) || 0 !== strpos( $j['download_url'], 'https://' ) ) {
		return null;
	}
	set_site_transient( 'tabi_erp_remote', $j, 3 * HOUR_IN_SECONDS );
	return $j;
}

function tabi_erp_update_item( $version, $package ) {
	return (object) array(
		'id'           => 'github.com/Juaco20/tabi-erp',
		'slug'         => 'tabi-erp',
		'plugin'       => plugin_basename( __FILE__ ),
		'new_version'  => $version,
		'url'          => 'https://github.com/Juaco20/tabi-erp',
		'package'      => $package,
		'requires_php' => '7.4',
		'icons'        => array(),
		'banners'      => array(),
	);
}

add_filter(
	'pre_set_site_transient_update_plugins',
	function ( $t ) {
		if ( ! is_object( $t ) || empty( $t->checked ) ) {
			return $t;
		}
		$base = plugin_basename( __FILE__ );
		$info = tabi_erp_remote_info();
		if ( $info && version_compare( $info['version'], TABI_ERP_VERSION, '>' ) ) {
			$t->response[ $base ] = tabi_erp_update_item( $info['version'], $info['download_url'] );
			unset( $t->no_update[ $base ] );
		} else {
			$t->no_update[ $base ] = tabi_erp_update_item( TABI_ERP_VERSION, '' );
			unset( $t->response[ $base ] );
		}
		return $t;
	}
);

add_filter(
	'plugins_api',
	function ( $res, $action, $args ) {
		if ( 'plugin_information' !== $action || empty( $args->slug ) || 'tabi-erp' !== $args->slug ) {
			return $res;
		}
		$info = tabi_erp_remote_info();
		if ( ! $info ) {
			return $res;
		}
		return (object) array(
			'name'          => 'Tabi ERP',
			'slug'          => 'tabi-erp',
			'version'       => $info['version'],
			'author'        => 'Tabi Coffee',
			'homepage'      => 'https://github.com/Juaco20/tabi-erp',
			'download_link' => $info['download_url'],
			'requires_php'  => '7.4',
			'sections'      => array( 'changelog' => wp_kses_post( isset( $info['changelog'] ) ? $info['changelog'] : '' ) ),
		);
	},
	10,
	3
);

add_action(
	'upgrader_process_complete',
	function () {
		delete_site_transient( 'tabi_erp_remote' );
	}
);

// "Buscar actualizaciones" en Escritorio > Actualizaciones también revisa GitHub al instante.
add_action(
	'load-update-core.php',
	function () {
		if ( isset( $_GET['force-check'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			delete_site_transient( 'tabi_erp_remote' );
		}
	}
);

add_filter(
	'plugin_row_meta',
	function ( $links, $file ) {
		if ( plugin_basename( __FILE__ ) === $file ) {
			$links[] = '<a href="' . esc_url( admin_url( 'update-core.php?force-check=1' ) ) . '">Buscar actualizaciones</a>';
		}
		return $links;
	},
	10,
	2
);

/* ------------------------------------------------------------------ */
/* Menú del administrador                                               */
/* ------------------------------------------------------------------ */
function tabi_erp_can() {
	return current_user_can( 'manage_woocommerce' ) || current_user_can( 'manage_options' );
}

add_action(
	'admin_menu',
	function () {
		$cap = current_user_can( 'manage_woocommerce' ) ? 'manage_woocommerce' : 'manage_options';
		add_menu_page( 'Tabi ERP', 'Tabi ERP', $cap, 'tabi-erp', 'tabi_erp_page', 'dashicons-coffee', 3 );
	}
);

function tabi_erp_page() {
	echo '<div id="tabi-erp" class="tabi-erp"><p style="padding:40px;font-size:16px">Cargando Tabi ERP…</p></div>';
}

add_action(
	'admin_enqueue_scripts',
	function ( $hook ) {
		if ( 'toplevel_page_tabi-erp' !== $hook ) {
			return;
		}
		$url = plugin_dir_url( __FILE__ );
		wp_enqueue_style( 'tabi-erp-fonts', 'https://fonts.googleapis.com/css2?family=Gluten:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap', array(), null );
		wp_enqueue_style( 'tabi-erp', $url . 'assets/app.css', array(), TABI_ERP_VERSION );
		wp_enqueue_script( 'tabi-erp', $url . 'assets/app.js', array(), TABI_ERP_VERSION, true );
		wp_localize_script(
			'tabi-erp',
			'TABI_ERP',
			array(
				'root'  => esc_url_raw( rest_url( 'tabi-erp/v1/' ) ),
				'nonce' => wp_create_nonce( 'wp_rest' ),
				'logo'  => $url . 'assets/logo.webp',
				'woo'   => class_exists( 'WooCommerce' ),
			)
		);
	}
);

/* ------------------------------------------------------------------ */
/* Pedidos de WooCommerce → formato del ERP                             */
/* ------------------------------------------------------------------ */
// Campos del ERP que se guardan en el pedido de WooCommerce (no tocan el pedido en sí).
function tabi_erp_woo_fields() {
	return array( 'entrega', 'entregaFecha', 'courier', 'costoEnvio', 'doc', 'folio', 'notas', 'abono', 'envio', 'pago', 'medio', 'blueOs' );
}

function tabi_erp_map_order( $o ) {
	$status = $o->get_status();
	$sname  = function_exists( 'wc_get_order_status_name' ) ? wc_get_order_status_name( $status ) : $status;
	$lower  = strtolower( remove_accents( $sname . ' ' . $status ) );

	if ( in_array( $status, array( 'cancelled', 'refunded', 'failed', 'trash' ), true ) ) {
		$entrega = 'Cancelado';
	} elseif ( 'completed' === $status ) {
		$entrega = 'Entregado';
	} elseif ( false !== strpos( $lower, 'listo' ) || false !== strpos( $lower, 'retir' ) ) {
		$entrega = 'Listo para retirar';
	} elseif ( false !== strpos( $lower, 'desp' ) || false !== strpos( $lower, 'envi' ) || false !== strpos( $lower, 'ship' ) ) {
		$entrega = 'Despachado';
	} else {
		$entrega = 'Por preparar';
	}

	$items = array();
	$lines = array();
	foreach ( $o->get_items() as $it ) {
		$items[] = $it->get_quantity() . ' × ' . $it->get_name();
		$lines[] = array(
			'n' => $it->get_name(),
			'q' => (int) $it->get_quantity(),
			't' => (int) round( (float) $it->get_total() + (float) $it->get_total_tax() ),
		);
	}

	$ship   = $o->get_shipping_method();
	$lship  = strtolower( remove_accents( (string) $ship ) );
	if ( false !== strpos( $lship, 'retir' ) || false !== strpos( $lship, 'local' ) || false !== strpos( $lship, 'pickup' ) ) {
		$envio = 'Retiro en Cantera Café';
	} elseif ( '' === $lship ) {
		$envio = 'Retiro en Cantera Café';
	} else {
		$envio = 'Courier';
	}

	$paid    = $o->is_paid() || 'completed' === $status || ( $o->get_date_paid() && ! in_array( $status, array( 'cancelled', 'refunded', 'failed' ), true ) );
	$created = $o->get_date_created();
	$name    = trim( $o->get_billing_first_name() . ' ' . $o->get_billing_last_name() );
	if ( '' === $name ) {
		$name = $o->get_billing_company() ? $o->get_billing_company() : 'Cliente web';
	}

	$r = array(
		'id'        => 'wc-' . $o->get_id(),
		'woo'       => $o->get_id(),
		'numero'    => $o->get_order_number(),
		'wooStatus' => $sname,
		'wooUrl'    => $o->get_edit_order_url(),
		'fecha'     => $created ? $created->date( 'Y-m-d' ) : '',
		'creado'    => $created ? $created->getTimestamp() * 1000 : 0,
		'cliente'   => $name,
		'contacto'  => trim( $o->get_billing_phone() . ' ' . $o->get_billing_email() ),
		'canal'     => 'Web tabicoffee.cl',
		'detalle'   => implode( ', ', $items ),
		'items'     => $lines,
		'email'     => strtolower( (string) $o->get_billing_email() ),
		'total'     => (int) round( (float) $o->get_total() ),
		'pago'      => $paid ? 'Pagado' : 'Pendiente',
		'medio'     => $o->get_payment_method_title(),
		'entrega'   => $entrega,
		'envio'     => $envio,
		'envioWoo'  => (string) $ship,
		'doc'       => 'Por emitir',
	);

	// Lo que se haya editado en el ERP manda sobre lo calculado.
	foreach ( tabi_erp_woo_fields() as $k ) {
		$v = $o->get_meta( '_tabi_' . $k, true );
		if ( '' !== $v && null !== $v ) {
			$r[ $k ] = in_array( $k, array( 'costoEnvio', 'abono' ), true ) ? (int) $v : $v;
		}
	}
	// Si WooCommerce lo canceló o lo completó después, eso gana.
	if ( 'Cancelado' === $entrega || 'Entregado' === $entrega ) {
		$r['entrega'] = $entrega;
	}
	if ( $paid ) {
		$r['pago']  = 'Pagado';
		$r['abono'] = $r['total'];
	}
	return $r;
}

function tabi_erp_woo_orders() {
	if ( ! function_exists( 'wc_get_orders' ) ) {
		return array();
	}
	$orders = wc_get_orders(
		array(
			'type'         => 'shop_order',
			'limit'        => 600,
			'orderby'      => 'date',
			'order'        => 'DESC',
			'status'       => array_diff( array_keys( wc_get_order_statuses() ), array( 'wc-checkout-draft' ) ),
			'date_created' => '>' . ( time() - 2 * YEAR_IN_SECONDS ),
		)
	);
	$out = array();
	foreach ( $orders as $o ) {
		if ( $o instanceof WC_Order && ! ( $o instanceof WC_Order_Refund ) ) {
			$out[] = tabi_erp_map_order( $o );
		}
	}
	return $out;
}

/* ------------------------------------------------------------------ */
/* Blue Express: estado de envíos por número de OS (seguimiento público de blue.cl) */
function tabi_erp_os( $os ) {
	return preg_replace( '/[^0-9]/', '', (string) $os );
}

function tabi_erp_dmy( $s ) {
	$s = trim( (string) $s );
	if ( preg_match( '/^([0-9]{2})-([0-9]{2})-([0-9]{4})(?: ([0-9]{2}):([0-9]{2}))?/', $s, $m ) ) {
		return $m[3] . '-' . $m[2] . '-' . $m[1] . ( isset( $m[4] ) ? ' ' . $m[4] . ':' . $m[5] : '' );
	}
	return $s;
}

function tabi_erp_blue_fetch( $os ) {
	$res = wp_remote_post(
		'https://www.blue.cl/api/tracking',
		array(
			'timeout' => 15,
			'headers' => array(
				'Content-Type' => 'application/json',
				'Accept'       => 'application/json',
				'Origin'       => 'https://www.blue.cl',
				'Referer'      => 'https://www.blue.cl/enviar/seguimiento?n_seguimiento=' . rawurlencode( $os ),
				'User-Agent'   => 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
			),
			'body'    => wp_json_encode( array( 'os' => (string) $os ) ),
		)
	);
	if ( is_wp_error( $res ) ) {
		return array( 'error' => $res->get_error_message() );
	}
	$code = (int) wp_remote_retrieve_response_code( $res );
	$j    = json_decode( wp_remote_retrieve_body( $res ), true );
	if ( 200 !== $code || ! is_array( $j ) || empty( $j['data'] ) ) {
		return array( 'error' => 'Respuesta ' . $code );
	}
	$d   = $j['data'];
	$ms  = isset( $d['macroState']['data']['traceMacrostates']['macrostates'] ) ? (array) $d['macroState']['data']['traceMacrostates']['macrostates'] : array();
	$act = null;
	foreach ( $ms as $m ) {
		if ( ! empty( $m['isActive'] ) ) {
			$act = $m;
		}
	}
	$g = isset( $d['generalInfo']['data'] ) && is_array( $d['generalInfo']['data'] ) ? $d['generalInfo']['data'] : array();
	$c = isset( $d['coreOs']['data'] ) && is_array( $d['coreOs']['data'] ) ? $d['coreOs']['data'] : array();
	if ( ! $act && empty( $g['serviceOrder'] ) ) {
		return array( 'error' => 'OS no encontrada' );
	}
	return array(
		'id'        => $act ? (string) $act['id'] : '',
		'estado'    => $act ? sanitize_text_field( $act['title'] ) : 'Sin información',
		'msg'       => $act ? sanitize_text_field( $act['message'] ) : '',
		'exc'       => $act ? ! empty( $act['isException'] ) : false,
		'ult'       => tabi_erp_dmy( isset( $g['lastDateMovement'] ) ? $g['lastDateMovement'] : '' ),
		'promesa'   => tabi_erp_dmy( isset( $g['promiseDate'] ) ? $g['promiseDate'] : '' ),
		'creada'    => tabi_erp_dmy( isset( $g['creationDate'] ) ? $g['creationDate'] : '' ),
		'destino'   => isset( $g['receiverDistrict'] ) ? sanitize_text_field( $g['receiverDistrict'] ) : '',
		'servicio'  => isset( $g['serviceType'] ) ? sanitize_text_field( $g['serviceType'] ) : '',
		'entregado' => tabi_erp_dmy( isset( $c['dateDL'] ) ? $c['dateDL'] . ' ' . ( isset( $c['timeDL'] ) ? $c['timeDL'] : '' ) : '' ),
		'upd'       => time(),
	);
}

function tabi_erp_blue_get() {
	$v = get_option( 'tabi_erp_blue', array() );
	return is_array( $v ) ? $v : array();
}

function tabi_erp_blue_store( $os, $r, &$store ) {
	$prev = isset( $store[ $os ] ) ? $store[ $os ] : null;
	if ( isset( $r['error'] ) && $prev && empty( $prev['error'] ) ) {
		$prev['fallo'] = $r['error'];
		$prev['upd']   = time();
		$store[ $os ]  = $prev;
	} else {
		$r['upd']     = time();
		$store[ $os ] = $r;
	}
}

function tabi_erp_blue_one( $os ) {
	$os = tabi_erp_os( $os );
	if ( '' === $os ) {
		return;
	}
	$store = tabi_erp_blue_get();
	tabi_erp_blue_store( $os, tabi_erp_blue_fetch( $os ), $store );
	update_option( 'tabi_erp_blue', $store, false );
}

function tabi_erp_blue_all_os() {
	global $wpdb;
	$list = array();
	$rows = $wpdb->get_col( $wpdb->prepare( 'SELECT data FROM ' . tabi_erp_table() . ' WHERE col = %s', 'pedidos' ) ); // phpcs:ignore
	foreach ( (array) $rows as $raw ) {
		$d = json_decode( $raw, true );
		if ( is_array( $d ) && ! empty( $d['blueOs'] ) ) {
			$list[] = tabi_erp_os( $d['blueOs'] );
		}
	}
	foreach ( tabi_erp_woo_orders() as $p ) {
		if ( ! empty( $p['blueOs'] ) ) {
			$list[] = tabi_erp_os( $p['blueOs'] );
		}
	}
	return array_values( array_unique( array_filter( $list ) ) );
}

function tabi_erp_blue_sync( $force = false ) {
	$store = tabi_erp_blue_get();
	$n     = 0;
	foreach ( tabi_erp_blue_all_os() as $os ) {
		$prev = isset( $store[ $os ] ) ? $store[ $os ] : null;
		if ( $prev && 'DELIVERED' === ( isset( $prev['id'] ) ? $prev['id'] : '' ) ) {
			continue;
		}
		if ( ! $force && $prev && empty( $prev['error'] ) && time() - (int) $prev['upd'] < 1500 ) {
			continue;
		}
		if ( $n >= 40 ) {
			break;
		}
		tabi_erp_blue_store( $os, tabi_erp_blue_fetch( $os ), $store );
		$n++;
	}
	update_option( 'tabi_erp_blue', $store, false );
	return $n;
}

function tabi_erp_blue_attach( $pedidos ) {
	$store = tabi_erp_blue_get();
	foreach ( $pedidos as $i => $p ) {
		$os = isset( $p['blueOs'] ) ? tabi_erp_os( $p['blueOs'] ) : '';
		if ( '' === $os ) {
			continue;
		}
		$pedidos[ $i ]['blueOs'] = $os;
		if ( ! isset( $store[ $os ] ) ) {
			continue;
		}
		$b                     = $store[ $os ];
		$pedidos[ $i ]['blue'] = $b;
		$ent                   = isset( $p['entrega'] ) ? $p['entrega'] : '';
		if ( 'Cancelado' === $ent || ! empty( $b['error'] ) ) {
			continue;
		}
		if ( 'DELIVERED' === $b['id'] ) {
			$pedidos[ $i ]['entrega'] = 'Entregado';
		} elseif ( in_array( $ent, array( '', 'Por preparar', 'Preparando' ), true ) && in_array( $b['id'], array( 'ADMISSION_BLUE_POINT', 'PICKUP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY' ), true ) ) {
			$pedidos[ $i ]['entrega'] = 'Despachado';
		}
	}
	return $pedidos;
}

add_filter(
	'cron_schedules',
	function ( $s ) {
		$s['tabi_30min'] = array(
			'interval' => 1800,
			'display'  => 'Cada 30 minutos (Tabi ERP)',
		);
		return $s;
	}
);
add_action(
	'init',
	function () {
		if ( ! wp_next_scheduled( 'tabi_erp_blue_cron' ) ) {
			wp_schedule_event( time() + 60, 'tabi_30min', 'tabi_erp_blue_cron' );
		}
	}
);
add_action(
	'tabi_erp_blue_cron',
	function () {
		tabi_erp_blue_sync( false );
	}
);
register_deactivation_hook(
	__FILE__,
	function () {
		wp_clear_scheduled_hook( 'tabi_erp_blue_cron' );
	}
);

/* ------------------------------------------------------------------ */
/* API REST privada (solo administradores de la tienda)                */
/* ------------------------------------------------------------------ */
function tabi_erp_clean( $data ) {
	$out = array();
	if ( ! is_array( $data ) ) {
		return $out;
	}
	foreach ( $data as $k => $v ) {
		$k = preg_replace( '/[^A-Za-z0-9_]/', '', (string) $k );
		if ( '' === $k || 'id' === $k ) {
			continue;
		}
		if ( is_null( $v ) || is_bool( $v ) || is_int( $v ) || is_float( $v ) ) {
			$out[ $k ] = $v;
		} elseif ( is_string( $v ) ) {
			$out[ $k ] = sanitize_textarea_field( $v );
		}
	}
	return $out;
}

add_action(
	'rest_api_init',
	function () {
		$ns   = 'tabi-erp/v1';
		$perm = 'tabi_erp_can';

		register_rest_route(
			$ns,
			'/blue/refresh',
			array(
				'methods'             => 'POST',
				'permission_callback' => $perm,
				'callback'            => function () {
					return array( 'consultadas' => tabi_erp_blue_sync( true ) );
				},
			)
		);
		$cols = '(?P<col>pedidos|gastos|eventos|iva)';

		register_rest_route(
			$ns,
			'/data',
			array(
				'methods'             => 'GET',
				'permission_callback' => $perm,
				'callback'            => function () {
					global $wpdb;
					$S    = array(
						'pedidos' => array(),
						'gastos'  => array(),
						'eventos' => array(),
						'iva'     => array(),
					);
					$rows = $wpdb->get_results( 'SELECT id, col, data FROM ' . tabi_erp_table(), ARRAY_A ); // phpcs:ignore
					foreach ( (array) $rows as $r ) {
						$d = json_decode( $r['data'], true );
						if ( is_array( $d ) && isset( $S[ $r['col'] ] ) ) {
							$d['id']            = $r['id'];
							$S[ $r['col'] ][] = $d;
						}
					}
					$S['pedidos'] = tabi_erp_blue_attach( array_merge( $S['pedidos'], tabi_erp_woo_orders() ) );
					$res          = rest_ensure_response( $S );
					$res->header( 'Cache-Control', 'no-store' );
					return $res;
				},
			)
		);

		register_rest_route(
			$ns,
			'/item/' . $cols . '/(?P<id>[A-Za-z0-9_-]{4,40})',
			array(
				array(
					'methods'             => 'POST',
					'permission_callback' => $perm,
					'callback'            => function ( WP_REST_Request $req ) {
						global $wpdb;
						$data        = tabi_erp_clean( $req->get_json_params() );
						$data['upd'] = (int) round( microtime( true ) * 1000 );
						if ( ! empty( $data['blueOs'] ) ) {
							tabi_erp_blue_one( $data['blueOs'] );
						}
						$ok          = $wpdb->replace(
							tabi_erp_table(),
							array(
								'id'   => $req['id'],
								'col'  => $req['col'],
								'data' => wp_json_encode( $data ),
								'upd'  => $data['upd'],
							),
							array( '%s', '%s', '%s', '%d' )
						);
						return false === $ok ? new WP_Error( 'tabi_erp_db', 'No se pudo guardar', array( 'status' => 500 ) ) : array( 'ok' => true );
					},
				),
				array(
					'methods'             => 'DELETE',
					'permission_callback' => $perm,
					'callback'            => function ( WP_REST_Request $req ) {
						global $wpdb;
						$wpdb->delete( tabi_erp_table(), array( 'id' => $req['id'], 'col' => $req['col'] ), array( '%s', '%s' ) );
						return array( 'ok' => true );
					},
				),
			)
		);

		register_rest_route(
			$ns,
			'/woo/(?P<order>\d+)',
			array(
				'methods'             => 'POST',
				'permission_callback' => $perm,
				'callback'            => function ( WP_REST_Request $req ) {
					$o = wc_get_order( (int) $req['order'] );
					if ( ! $o ) {
						return new WP_Error( 'tabi_erp_404', 'Pedido no encontrado', array( 'status' => 404 ) );
					}
					$data = tabi_erp_clean( $req->get_json_params() );
					foreach ( tabi_erp_woo_fields() as $k ) {
						if ( array_key_exists( $k, $data ) ) {
							if ( null === $data[ $k ] || '' === $data[ $k ] ) {
								$o->delete_meta_data( '_tabi_' . $k );
							} else {
								$o->update_meta_data( '_tabi_' . $k, $data[ $k ] );
							}
						}
					}
					$o->save();
					if ( ! empty( $data['blueOs'] ) ) {
						tabi_erp_blue_one( $data['blueOs'] );
					}
					return array( 'ok' => true );
				},
			)
		);
	}
);
