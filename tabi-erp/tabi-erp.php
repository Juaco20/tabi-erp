<?php
/**
 * Plugin Name: Tabi ERP
 * Description: Gestión de Tabi Coffee: pedidos de WooCommerce en tiempo real, envíos, documentos, gastos, IVA y calendario de eventos.
  * Version: 1.10.1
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

define( 'TABI_ERP_VERSION', '1.10.1' );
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
	},
	1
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
				'doc'   => admin_url( 'admin-post.php?action=tabi_erp_doc&_wpnonce=' . wp_create_nonce( 'tabi_erp_doc' ) ),
			)
		);
	}
);

/* ------------------------------------------------------------------ */
/* Pedidos de WooCommerce → formato del ERP                             */
/* ------------------------------------------------------------------ */
// Campos del ERP que se guardan en el pedido de WooCommerce (no tocan el pedido en sí).
function tabi_erp_woo_fields() {
	return array( 'adj', 'entrega', 'entregaFecha', 'courier', 'costoEnvio', 'doc', 'folio', 'notas', 'abono', 'envio', 'pago', 'medio', 'blueOs' );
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
		$vi      = tabi_erp_item_info( $it );
		$lines[] = array(
			'pid' => $it->get_variation_id() ? $it->get_variation_id() : $it->get_product_id(),
			'g'   => $vi['g'],
			'mol' => $vi['mol'],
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
	} elseif ( false !== strpos( $lship, 'blue' ) ) {
		$envio = 'Blue Express';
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
		'num'       => tabi_erp_order_num( $o ),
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
		'telefono'  => (string) $o->get_billing_phone(),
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

function tabi_erp_blue_cfg_public() {
	$c = get_option( 'tabi_erp_blue_cfg', array() );
	$c = is_array( $c ) ? $c : array();
	$p = array_merge(
		array( 'g250' => 0.3, 'g500' => 0.55, 'g1000' => 1.1, 'pack' => 1.1, 'unidad' => 0.25, 'caja' => 0.1 ),
		isset( $c['pesos'] ) && is_array( $c['pesos'] ) ? $c['pesos'] : array()
	);
	return array(
		'entorno'      => isset( $c['entorno'] ) ? $c['entorno'] : 'QA (pruebas)',
		'cuenta'       => isset( $c['cuenta'] ) ? $c['cuenta'] : '',
		'usuario'      => isset( $c['usuario'] ) ? $c['usuario'] : '',
		'servicio'     => isset( $c['servicio'] ) ? $c['servicio'] : 'Express',
		'origenDir'    => isset( $c['origenDir'] ) ? $c['origenDir'] : '',
		'origenComuna' => isset( $c['origenComuna'] ) ? $c['origenComuna'] : 'Villa Alemana',
		'origenTel'    => isset( $c['origenTel'] ) ? $c['origenTel'] : '',
		'tieneApikey'  => ! empty( $c['apikey'] ),
		'tieneToken'   => ! empty( $c['token'] ),
		'pesos'        => $p,
		'api'          => false,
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
		wp_clear_scheduled_hook( 'tabi_erp_respaldo_cron' );
		wp_clear_scheduled_hook( 'tabi_erp_diario_cron' );
	}
);

/* ------------------------------------------------------------------ */
/* Inventario: el ERP es el stock oficial (gramos por origen o unidades) */
/* ------------------------------------------------------------------ */
function tabi_erp_recetas() {
	$r = get_option( 'tabi_erp_recetas', array() );
	return is_array( $r ) ? $r : array();
}

// Gramos de una variación según su atributo de tamaño (250 GRS, 500 GRS, 1 KG...).
function tabi_erp_size_g( $text ) {
	if ( preg_match( '/(\d+(?:[.,]\d+)?)\s*-?\s*(kg|kilo|k|grs|gr|g)\b/i', (string) $text, $m ) ) {
		$n = (float) str_replace( ',', '.', $m[1] );
		return (int) round( in_array( strtolower( $m[2] ), array( 'kg', 'kilo', 'k' ), true ) ? $n * 1000 : $n );
	}
	return 0;
}

function tabi_erp_var_info( $p ) {
	$g   = 0;
	$mol = '';
	if ( $p && $p->is_type( 'variation' ) ) {
		foreach ( $p->get_variation_attributes() as $k => $v ) {
			$label = $v;
			$tax   = str_replace( 'attribute_', '', $k );
			if ( taxonomy_exists( $tax ) ) {
				$t = get_term_by( 'slug', $v, $tax );
				if ( $t ) {
					$label = $t->name;
				}
			}
			if ( false !== stripos( $k, 'molienda' ) ) {
				$mol = $label;
			} elseif ( ! $g ) {
				$g = tabi_erp_size_g( $label );
			}
		}
	}
	return array( 'g' => $g, 'mol' => $mol );
}

// Tamaño y molienda desde los datos guardados en la línea del pedido (sin cargar el producto).
function tabi_erp_item_info( $it ) {
	$g   = 0;
	$mol = '';
	foreach ( $it->get_meta_data() as $m ) {
		$d = $m->get_data();
		if ( ! is_string( $d['value'] ) || '' === $d['value'] || '_' === substr( (string) $d['key'], 0, 1 ) ) {
			continue;
		}
		if ( false !== stripos( $d['key'], 'molienda' ) ) {
			$mol = ucfirst( str_replace( '-', ' ', $d['value'] ) );
		} elseif ( ! $g ) {
			$g = tabi_erp_size_g( $d['value'] );
		}
	}
	return array( 'g' => $g, 'mol' => $mol );
}

// Lo que consume una unidad de un producto o variación: array( origen => cantidad ).
function tabi_erp_consumo( $pid, $qty = 1 ) {
	$p = wc_get_product( (int) $pid );
	if ( ! $p ) {
		return array();
	}
	$parent = $p->is_type( 'variation' ) ? $p->get_parent_id() : $p->get_id();
	$rec    = tabi_erp_recetas();
	$r      = isset( $rec[ $parent ] ) ? $rec[ $parent ] : null;
	if ( ! $r || empty( $r['t'] ) || 'no' === $r['t'] ) {
		return array();
	}
	$out = array();
	if ( 'origen' === $r['t'] && ! empty( $r['o'] ) ) {
		$info = tabi_erp_var_info( $p );
		$g    = $info['g'] ? $info['g'] : ( isset( $r['g'] ) ? (int) $r['g'] : 0 );
		if ( $g ) {
			$out[ $r['o'] ] = $g * $qty;
		}
	} elseif ( 'pack' === $r['t'] && ! empty( $r['p'] ) && is_array( $r['p'] ) ) {
		foreach ( $r['p'] as $part ) {
			if ( ! empty( $part['o'] ) && ! empty( $part['g'] ) ) {
				$out[ $part['o'] ] = ( isset( $out[ $part['o'] ] ) ? $out[ $part['o'] ] : 0 ) + (int) $part['g'] * $qty;
			}
		}
	} elseif ( 'unidad' === $r['t'] && ! empty( $r['o'] ) ) {
		$out[ $r['o'] ] = $qty * ( isset( $r['u'] ) && $r['u'] ? (int) $r['u'] : 1 );
	}
	return $out;
}

function tabi_erp_stock() {
	global $wpdb;
	$s    = array();
	$rows = $wpdb->get_col( $wpdb->prepare( 'SELECT data FROM ' . tabi_erp_table() . ' WHERE col = %s', 'movs' ) ); // phpcs:ignore
	foreach ( (array) $rows as $raw ) {
		$d = json_decode( $raw, true );
		if ( is_array( $d ) && ! empty( $d['o'] ) ) {
			$s[ $d['o'] ] = ( isset( $s[ $d['o'] ] ) ? $s[ $d['o'] ] : 0 ) + (float) $d['q'];
		}
	}
	return $s;
}

// Reemplaza los movimientos de venta de un pedido (web o manual) por los que corresponden ahora.
function tabi_erp_set_movs( $ref, $cons, $fecha, $nota, $tipo = 'Venta' ) {
	global $wpdb;
	$ref = preg_replace( '/[^A-Za-z0-9_-]/', '', (string) $ref );
	$wpdb->query( $wpdb->prepare( 'DELETE FROM ' . tabi_erp_table() . " WHERE col = 'movs' AND id LIKE %s", 'mv-' . $wpdb->esc_like( $ref ) . '-%' ) ); // phpcs:ignore
	foreach ( $cons as $o => $q ) {
		$data = array(
			'o'     => $o,
			'q'     => -1 * $q,
			'tipo'  => $tipo,
			'ref'   => $ref,
			'fecha' => $fecha,
			'nota'  => $nota,
			'upd'   => (int) round( microtime( true ) * 1000 ),
		);
		$wpdb->replace(
			tabi_erp_table(),
			array(
				'id'   => substr( 'mv-' . $ref . '-' . substr( md5( $o ), 0, 6 ), 0, 40 ),
				'col'  => 'movs',
				'data' => wp_json_encode( $data ),
				'upd'  => $data['upd'],
			),
			array( '%s', '%s', '%s', '%d' )
		);
	}
}

function tabi_erp_lines_consumo( $lines ) {
	$cons = array();
	foreach ( (array) $lines as $l ) {
		if ( empty( $l['pid'] ) || empty( $l['q'] ) ) {
			continue;
		}
		foreach ( tabi_erp_consumo( (int) $l['pid'], (float) $l['q'] ) as $o => $q ) {
			$cons[ $o ] = ( isset( $cons[ $o ] ) ? $cons[ $o ] : 0 ) + $q;
		}
	}
	return $cons;
}

// Pedido manual guardado o borrado.
function tabi_erp_pedido_movs( $id, $data ) {
	if ( null === $data || ( isset( $data['entrega'] ) && 'Cancelado' === $data['entrega'] ) ) {
		tabi_erp_set_movs( $id, array(), '', '' );
	} else {
		tabi_erp_set_movs( $id, tabi_erp_lines_consumo( isset( $data['items'] ) ? $data['items'] : array() ), isset( $data['fecha'] ) ? $data['fecha'] : '', isset( $data['cliente'] ) ? $data['cliente'] : '' );
	}
	tabi_erp_sync_woo();
}

// Pedido de la web: descuenta cuando está pagado o en proceso, devuelve si se cancela.
function tabi_erp_order_movs( $o ) {
	if ( ! $o instanceof WC_Order || $o instanceof WC_Order_Refund ) {
		return;
	}
	$inicio  = (int) get_option( 'tabi_erp_inv_inicio', 0 );
	$created = $o->get_date_created();
	if ( ! $inicio || ! $created || $created->getTimestamp() < $inicio ) {
		return;
	}
	$st   = $o->get_status();
	$ref  = 'wc-' . $o->get_id();
	$cons = array();
	if ( ! in_array( $st, array( 'pending', 'cancelled', 'refunded', 'failed', 'checkout-draft', 'trash' ), true ) ) {
		$lines = array();
		foreach ( $o->get_items() as $it ) {
			$lines[] = array(
				'pid' => $it->get_variation_id() ? $it->get_variation_id() : $it->get_product_id(),
				'q'   => (float) $it->get_quantity(),
			);
		}
		$cons = tabi_erp_lines_consumo( $lines );
	}
	tabi_erp_set_movs( $ref, $cons, $created->date( 'Y-m-d' ), 'Web #' . $o->get_order_number() );
	tabi_erp_sync_woo();
}
add_action(
	'woocommerce_order_status_changed',
	function ( $id, $from, $to, $order ) {
		tabi_erp_order_movs( $order );
	},
	20,
	4
);
add_action(
	'woocommerce_checkout_order_processed',
	function ( $id ) {
		tabi_erp_order_movs( wc_get_order( $id ) );
	},
	20,
	1
);

// La tienda muestra disponible o agotado según el stock del ERP.
function tabi_erp_sync_woo() {
	if ( ! get_option( 'tabi_erp_inv_sync' ) || ! function_exists( 'wc_get_product' ) ) {
		return 0;
	}
	$stock = tabi_erp_stock();
	$n     = 0;
	foreach ( tabi_erp_recetas() as $pid => $r ) {
		if ( empty( $r['t'] ) || 'no' === $r['t'] ) {
			continue;
		}
		$p = wc_get_product( (int) $pid );
		if ( ! $p ) {
			continue;
		}
		if ( true === $p->get_manage_stock() ) {
			$p->set_manage_stock( false );
			$p->save();
		}
		$kids = $p->is_type( 'variable' ) ? $p->get_children() : array( $p->get_id() );
		foreach ( $kids as $vid ) {
			$v = wc_get_product( $vid );
			if ( ! $v ) {
				continue;
			}
			$need = tabi_erp_consumo( $vid, 1 );
			$ok   = ! empty( $need );
			foreach ( $need as $o => $q ) {
				if ( ( isset( $stock[ $o ] ) ? $stock[ $o ] : 0 ) + 1e-6 < $q ) {
					$ok = false;
				}
			}
			$want = $ok ? 'instock' : 'outofstock';
			$ch   = false;
			if ( $v->is_type( 'variation' ) && $v->get_manage_stock() ) {
				$v->set_manage_stock( false );
				$ch = true;
			}
			if ( $v->get_stock_status() !== $want ) {
				$v->set_stock_status( $want );
				$ch = true;
			}
			if ( $ch ) {
				$v->save();
				$n++;
			}
		}
		if ( $p->is_type( 'variable' ) ) {
			WC_Product_Variable::sync( $p->get_id() );
		}
	}
	return $n;
}

// Catálogo para el selector de productos de los pedidos manuales.
function tabi_erp_catalogo() {
	if ( ! function_exists( 'wc_get_product' ) ) {
		return array();
	}
	$out = array();
	foreach ( tabi_erp_recetas() as $pid => $r ) {
		if ( empty( $r['t'] ) || 'no' === $r['t'] ) {
			continue;
		}
		$p = wc_get_product( (int) $pid );
		if ( ! $p || 'trash' === $p->get_status() ) {
			continue;
		}
		$item = array(
			'pid'   => (int) $pid,
			'n'     => ! empty( $r['a'] ) ? $r['a'] : $p->get_name(),
			'full'  => $p->get_name(),
			'pub'   => 'publish' === $p->get_status(),
			'sizes' => array(),
		);
		if ( $p->is_type( 'variable' ) ) {
			$sizes = array();
			foreach ( $p->get_children() as $vid ) {
				$v = wc_get_product( $vid );
				if ( ! $v ) {
					continue;
				}
				$info = tabi_erp_var_info( $v );
				$k    = (string) $info['g'];
				if ( ! isset( $sizes[ $k ] ) ) {
					$sizes[ $k ] = array(
						'g'     => $info['g'],
						'price' => (int) round( (float) $v->get_price() ),
						'vars'  => array(),
					);
				}
				if ( ! $sizes[ $k ]['price'] ) {
					$sizes[ $k ]['price'] = (int) round( (float) $v->get_price() );
				}
				$sizes[ $k ]['vars'][] = array(
					'id'  => $vid,
					'mol' => $info['mol'],
				);
			}
			ksort( $sizes, SORT_NUMERIC );
			$item['sizes'] = array_values( $sizes );
		} else {
			$item['sizes'][] = array(
				'g'     => 0,
				'price' => (int) round( (float) $p->get_price() ),
				'vars'  => array(
					array(
						'id'  => $p->get_id(),
						'mol' => '',
					),
				),
			);
		}
		$out[] = $item;
	}
	return $out;
}

// Productos de la tienda, para configurar qué descuenta cada uno.
function tabi_erp_productos_tienda() {
	$out = array();
	if ( ! function_exists( 'wc_get_products' ) ) {
		return $out;
	}
	foreach ( wc_get_products( array( 'limit' => 200, 'status' => array( 'publish', 'private', 'draft' ) ) ) as $p ) {
		$out[] = array(
			'pid'  => $p->get_id(),
			'n'    => $p->get_name(),
			'tipo' => $p->get_type(),
			'pub'  => 'publish' === $p->get_status(),
		);
	}
	return $out;
}

/* ------------------------------------------------------------------ */
/* Clientes de la tienda: cada compra web crea o completa su ficha      */
/* ------------------------------------------------------------------ */
function tabi_erp_cliente_from_order( $o ) {
	if ( ! $o instanceof WC_Order || $o instanceof WC_Order_Refund ) {
		return;
	}
	if ( in_array( $o->get_status(), array( 'checkout-draft', 'trash' ), true ) ) {
		return;
	}
	global $wpdb;
	$email = strtolower( trim( (string) $o->get_billing_email() ) );
	$tel   = trim( (string) $o->get_billing_phone() );
	if ( '' === $email && '' === $tel ) {
		return;
	}
	$nombre = trim( $o->get_billing_first_name() . ' ' . $o->get_billing_last_name() );
	$rut    = '';
	foreach ( $o->get_meta_data() as $m ) {
		$d = $m->get_data();
		if ( is_string( $d['value'] ) && false !== stripos( $d['key'], 'rut' ) && preg_match( '/^[0-9.\s]{6,12}-?[0-9kK]$/', trim( $d['value'] ) ) ) {
			$rut = trim( $d['value'] );
			break;
		}
	}
	$dir   = trim( $o->get_billing_address_1() . ' ' . $o->get_billing_address_2() );
	$datos = array(
		'tipo'      => 'Persona',
		'nombre'    => '' !== $nombre ? $nombre : ( $o->get_billing_company() ? $o->get_billing_company() : 'Cliente web' ),
		'email'     => $email,
		'telefono'  => $tel,
		'rut'       => $rut,
		'direccion' => $dir,
		'comuna'    => (string) $o->get_billing_city(),
		'ciudad'    => (string) $o->get_billing_state(),
		'doc'       => 'Boleta',
		'canal'     => 'Web tabicoffee.cl',
		'origen'    => 'Tienda web',
		'notas'     => $o->get_billing_company() ? 'Empresa indicada en la compra: ' . $o->get_billing_company() : '',
	);
	// ¿Ya existe? Se busca por correo y, si no hay correo, por teléfono.
	$rows  = $wpdb->get_results( $wpdb->prepare( 'SELECT id, data FROM ' . tabi_erp_table() . ' WHERE col = %s', 'clientes' ), ARRAY_A ); // phpcs:ignore
	$found = null;
	foreach ( (array) $rows as $r ) {
		$d = json_decode( $r['data'], true );
		if ( ! is_array( $d ) ) {
			continue;
		}
		$de = strtolower( isset( $d['email'] ) ? (string) $d['email'] : '' );
		$dt = preg_replace( '/\D/', '', isset( $d['telefono'] ) ? (string) $d['telefono'] : '' );
		if ( ( '' !== $email && $de === $email ) || ( '' === $email && '' !== $tel && $dt === preg_replace( '/\D/', '', $tel ) ) ) {
			$found = array( $r['id'], $d );
			break;
		}
	}
	$now = (int) round( microtime( true ) * 1000 );
	if ( $found ) {
		// Solo completa lo que falte; nunca pisa lo que ya editaste.
		$d   = $found[1];
		$cam = false;
		foreach ( array( 'telefono', 'rut', 'direccion', 'comuna', 'ciudad', 'email' ) as $k ) {
			if ( empty( $d[ $k ] ) && ! empty( $datos[ $k ] ) ) {
				$d[ $k ] = $datos[ $k ];
				$cam     = true;
			}
		}
		if ( ! $cam ) {
			return;
		}
		$d['upd'] = $now;
		$wpdb->update( tabi_erp_table(), array( 'data' => wp_json_encode( $d ), 'upd' => $now ), array( 'id' => $found[0] ), array( '%s', '%d' ), array( '%s' ) );
		return;
	}
	$datos['creado'] = $created = $o->get_date_created() ? $o->get_date_created()->getTimestamp() * 1000 : $now;
	$datos['upd']    = $now;
	$wpdb->replace(
		tabi_erp_table(),
		array(
			'id'   => 'cli-w' . substr( md5( '' !== $email ? $email : $tel ), 0, 12 ),
			'col'  => 'clientes',
			'data' => wp_json_encode( $datos ),
			'upd'  => $now,
		),
		array( '%s', '%s', '%s', '%d' )
	);
}

function tabi_erp_web_order_hook( $order ) {
	$o = is_numeric( $order ) ? wc_get_order( $order ) : $order;
	tabi_erp_cliente_from_order( $o );
	tabi_erp_order_movs( $o );
}
add_action( 'woocommerce_store_api_checkout_order_processed', 'tabi_erp_web_order_hook', 20, 1 );
add_action(
	'woocommerce_order_status_changed',
	function ( $id, $from, $to, $order ) {
		tabi_erp_cliente_from_order( $order );
	},
	25,
	4
);

// Una sola vez: crea las fichas de quienes ya compraron en la tienda.
add_action(
	'admin_init',
	function () {
		if ( get_option( 'tabi_erp_cli_backfill' ) || ! function_exists( 'wc_get_orders' ) || ! tabi_erp_can() ) {
			return;
		}
		update_option( 'tabi_erp_cli_backfill', time() );
		$orders = wc_get_orders(
			array(
				'type'    => 'shop_order',
				'limit'   => 600,
				'orderby' => 'date',
				'order'   => 'ASC',
				'status'  => array_diff( array_keys( wc_get_order_statuses() ), array( 'wc-checkout-draft' ) ),
			)
		);
		foreach ( $orders as $o ) {
			tabi_erp_cliente_from_order( $o );
		}
	}
);

/* ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ */
/* Número correlativo propio para todos los pedidos (TB-0001...)        */
/* ------------------------------------------------------------------ */
function tabi_erp_next_num() {
	global $wpdb;
	// Incremento atómico en la tabla de opciones.
	$opt = 'tabi_erp_seq';
	if ( false === get_option( $opt ) ) {
		add_option( $opt, 0, '', 'no' );
	}
	$wpdb->query( $wpdb->prepare( "UPDATE {$wpdb->options} SET option_value = LAST_INSERT_ID(option_value + 1) WHERE option_name = %s", $opt ) ); // phpcs:ignore
	$n = (int) $wpdb->get_var( 'SELECT LAST_INSERT_ID()' );
	wp_cache_delete( $opt, 'options' );
	return 'TB-' . str_pad( (string) $n, 4, '0', STR_PAD_LEFT );
}

function tabi_erp_order_num( $o ) {
	$n = $o->get_meta( '_tabi_num', true );
	if ( ! $n && get_option( 'tabi_erp_num_backfill' ) ) {
		$n = tabi_erp_next_num();
		$o->update_meta_data( '_tabi_num', $n );
		$o->save_meta_data();
	}
	return (string) $n;
}

// Una sola vez: numera todos los pedidos existentes en orden de fecha.
add_action(
	'admin_init',
	function () {
		if ( get_option( 'tabi_erp_num_backfill' ) || ! function_exists( 'wc_get_orders' ) || ! tabi_erp_can() ) {
			return;
		}
		global $wpdb;
		$todo = array();
		foreach ( wc_get_orders( array( 'type' => 'shop_order', 'limit' => 1000, 'status' => array_diff( array_keys( wc_get_order_statuses() ), array( 'wc-checkout-draft' ) ) ) ) as $o ) {
			$c      = $o->get_date_created();
			$todo[] = array( $c ? $c->getTimestamp() : 0, 'w', $o );
		}
		$rows = $wpdb->get_results( $wpdb->prepare( 'SELECT id, data FROM ' . tabi_erp_table() . ' WHERE col = %s', 'pedidos' ), ARRAY_A ); // phpcs:ignore
		foreach ( (array) $rows as $r ) {
			$d = json_decode( $r['data'], true );
			if ( is_array( $d ) ) {
				$t      = ! empty( $d['fecha'] ) ? strtotime( $d['fecha'] . ' 12:00:00' ) : 0;
				$todo[] = array( $t, 'm', array( $r['id'], $d ) );
			}
		}
		usort(
			$todo,
			function ( $a, $b ) {
				return $a[0] - $b[0];
			}
		);
		update_option( 'tabi_erp_num_backfill', time() );
		foreach ( $todo as $t ) {
			if ( 'w' === $t[1] ) {
				if ( ! $t[2]->get_meta( '_tabi_num', true ) ) {
					$t[2]->update_meta_data( '_tabi_num', tabi_erp_next_num() );
					$t[2]->save_meta_data();
				}
			} elseif ( empty( $t[2][1]['num'] ) ) {
				$d        = $t[2][1];
				$d['num'] = tabi_erp_next_num();
				$wpdb->update( tabi_erp_table(), array( 'data' => wp_json_encode( $d ) ), array( 'id' => $t[2][0] ), array( '%s' ), array( '%s' ) );
			}
		}
	},
	5
);

/* ------------------------------------------------------------------ */
/* Ajustes generales guardados como documentos ('ajustes')              */
/* ------------------------------------------------------------------ */
function tabi_erp_ajuste( $id ) {
	global $wpdb;
	$raw = $wpdb->get_var( $wpdb->prepare( 'SELECT data FROM ' . tabi_erp_table() . ' WHERE col = %s AND id = %s', 'ajustes', $id ) ); // phpcs:ignore
	$d   = $raw ? json_decode( $raw, true ) : array();
	return is_array( $d ) ? $d : array();
}

/* ------------------------------------------------------------------ */
/* Costos: café por kg (inventario) + envase y etiqueta por formato     */
/* ------------------------------------------------------------------ */
function tabi_erp_costo_linea( $pid, $qty, $inv, $cst ) {
	$p = wc_get_product( (int) $pid );
	if ( ! $p ) {
		return null;
	}
	$parent = $p->is_type( 'variation' ) ? $p->get_parent_id() : $p->get_id();
	$rec    = tabi_erp_recetas();
	$r      = isset( $rec[ $parent ] ) ? $rec[ $parent ] : null;
	if ( ! $r || empty( $r['t'] ) || 'no' === $r['t'] ) {
		return null;
	}
	$c = 0;
	foreach ( tabi_erp_consumo( $pid, $qty ) as $o => $q ) {
		$ci = isset( $inv[ $o ]['costo'] ) ? (float) $inv[ $o ]['costo'] : 0;
		if ( $ci <= 0 ) {
			return null;
		}
		$c += ( isset( $inv[ $o ]['unidad'] ) && 'u' === $inv[ $o ]['unidad'] ) ? $q * $ci : $q / 1000 * $ci;
	}
	$et  = (float) ( isset( $cst['etiqueta'] ) ? $cst['etiqueta'] : 0 );
	$etq = function ( $k ) use ( $cst, $et ) {
		return isset( $cst[ 'et' . $k ] ) && '' !== $cst[ 'et' . $k ] ? (float) $cst[ 'et' . $k ] : $et;
	};
	if ( 'pack' === $r['t'] ) {
		$c += ( (float) ( isset( $cst['envPack'] ) ? $cst['envPack'] : 0 ) + $etq( 'Pack' ) ) * $qty;
	} elseif ( 'origen' === $r['t'] ) {
		$info = tabi_erp_var_info( $p );
		$g    = $info['g'];
		$c   += ( (float) ( isset( $cst[ 'env' . $g ] ) ? $cst[ 'env' . $g ] : 0 ) + $etq( $g ) ) * $qty;
	}
	return $c;
}

/* ------------------------------------------------------------------ */
/* Respaldo semanal en un repositorio privado de GitHub                 */
/* ------------------------------------------------------------------ */
function tabi_erp_respaldo_cfg_public() {
	$c = get_option( 'tabi_erp_respaldo', array() );
	$c = is_array( $c ) ? $c : array();
	return array(
		'repo'       => isset( $c['repo'] ) ? $c['repo'] : '',
		'tieneToken' => ! empty( $c['token'] ),
		'activo'     => ! empty( $c['activo'] ),
		'ultimo'     => isset( $c['ultimo'] ) ? $c['ultimo'] : '',
		'resultado'  => isset( $c['resultado'] ) ? $c['resultado'] : '',
	);
}

function tabi_erp_respaldo_datos() {
	global $wpdb;
	$out  = array(
		'generado'        => gmdate( 'c' ),
		'sitio'           => home_url(),
		'version'         => TABI_ERP_VERSION,
		'erp'             => array(),
		'recetas'         => tabi_erp_recetas(),
		'pedidos_web_erp' => array(),
	);
	$rows = $wpdb->get_results( 'SELECT id, col, data, upd FROM ' . tabi_erp_table(), ARRAY_A ); // phpcs:ignore
	foreach ( (array) $rows as $r ) {
		$out['erp'][] = array(
			'id'   => $r['id'],
			'col'  => $r['col'],
			'upd'  => (int) $r['upd'],
			'data' => json_decode( $r['data'], true ),
		);
	}
	foreach ( tabi_erp_woo_orders() as $p ) {
		$e = array(
			'id'     => $p['id'],
			'numero' => $p['numero'],
		);
		foreach ( array_merge( tabi_erp_woo_fields(), array( 'num' ) ) as $k ) {
			if ( isset( $p[ $k ] ) ) {
				$e[ $k ] = $p[ $k ];
			}
		}
		$out['pedidos_web_erp'][] = $e;
	}
	return $out;
}

function tabi_erp_respaldo_ahora() {
	$c = get_option( 'tabi_erp_respaldo', array() );
	$c = is_array( $c ) ? $c : array();
	if ( empty( $c['repo'] ) || empty( $c['token'] ) ) {
		return 'Falta configurar el repositorio o el token';
	}
	$path = 'respaldos/tabi-erp-' . wp_date( 'Y-m-d-His' ) . '.json';
	$body = wp_json_encode( tabi_erp_respaldo_datos(), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE );
	$res  = wp_remote_request(
		'https://api.github.com/repos/' . $c['repo'] . '/contents/' . $path,
		array(
			'method'  => 'PUT',
			'timeout' => 30,
			'headers' => array(
				'Authorization'        => 'Bearer ' . $c['token'],
				'Accept'               => 'application/vnd.github+json',
				'X-GitHub-Api-Version' => '2022-11-28',
				'User-Agent'           => 'Tabi-ERP',
			),
			'body'    => wp_json_encode(
				array(
					'message' => 'Respaldo Tabi ERP ' . wp_date( 'Y-m-d H:i' ),
					'content' => base64_encode( $body ), // phpcs:ignore
				)
			),
		)
	);
	$code           = is_wp_error( $res ) ? 0 : (int) wp_remote_retrieve_response_code( $res );
	$ok             = in_array( $code, array( 200, 201 ), true );
	$msg            = $ok ? 'OK: ' . $path : ( is_wp_error( $res ) ? $res->get_error_message() : 'GitHub respondió ' . $code . ( in_array( $code, array( 401, 403, 404 ), true ) ? ' (revisa el nombre del repositorio y los permisos del token)' : '' ) );
	$c['ultimo']    = wp_date( 'Y-m-d H:i' );
	$c['resultado'] = $msg;
	update_option( 'tabi_erp_respaldo', $c, false );
	return $msg;
}

/* ------------------------------------------------------------------ */
/* Reporte mensual por correo                                           */
/* ------------------------------------------------------------------ */
function tabi_erp_clp( $n ) {
	return ( $n < 0 ? '-$' : '$' ) . number_format( abs( round( $n ) ), 0, ',', '.' );
}

function tabi_erp_reporte_html( $mes ) {
	global $wpdb;
	$ini  = $mes . '-01';
	$fin  = gmdate( 'Y-m-t', strtotime( $ini ) );
	$S    = array(
		'pedidos' => array(),
		'gastos'  => array(),
		'eventos' => array(),
		'inv'     => array(),
		'movs'    => array(),
	);
	$rows = $wpdb->get_results( 'SELECT id, col, data FROM ' . tabi_erp_table(), ARRAY_A ); // phpcs:ignore
	foreach ( (array) $rows as $r ) {
		$d = json_decode( $r['data'], true );
		if ( is_array( $d ) && isset( $S[ $r['col'] ] ) ) {
			$d['id']          = $r['id'];
			$S[ $r['col'] ][] = $d;
		}
	}
	$inv = array();
	foreach ( $S['inv'] as $i ) {
		$inv[ $i['id'] ] = $i;
	}
	$cst    = tabi_erp_ajuste( 'costos' );
	$peds   = array_filter(
		array_merge( $S['pedidos'], tabi_erp_woo_orders() ),
		function ( $p ) use ( $ini, $fin ) {
			return ! empty( $p['fecha'] ) && $p['fecha'] >= $ini && $p['fecha'] <= $fin && ( empty( $p['entrega'] ) || 'Cancelado' !== $p['entrega'] );
		}
	);
	$ventas = 0;
	$costo  = 0;
	$netoc  = 0;
	$prod   = array();
	$web    = 0;
	foreach ( $peds as $p ) {
		$ventas += (float) ( isset( $p['total'] ) ? $p['total'] : 0 );
		if ( ! empty( $p['woo'] ) ) {
			$web++;
		}
		$cp = 0;
		$ok = ! empty( $p['items'] );
		foreach ( (array) ( isset( $p['items'] ) ? $p['items'] : array() ) as $l ) {
			if ( empty( $l['pid'] ) ) {
				$ok = false;
				continue;
			}
			$c = tabi_erp_costo_linea( $l['pid'], (float) $l['q'], $inv, $cst );
			if ( null === $c ) {
				$ok = false;
			} else {
				$cp += $c;
			}
			$k = isset( $l['n'] ) ? $l['n'] : '';
			if ( ! isset( $prod[ $k ] ) ) {
				$prod[ $k ] = array( 0, 0 );
			}
			$prod[ $k ][0] += (float) $l['q'];
			$prod[ $k ][1] += (float) ( isset( $l['t'] ) ? $l['t'] : 0 );
		}
		if ( $ok && in_array( isset( $p['envio'] ) ? $p['envio'] : '', array( 'Blue Express', 'Courier', 'Despacho propio', 'Mercado Envíos' ), true ) ) {
			$cp += (float) ( isset( $cst['empEnvio'] ) ? $cst['empEnvio'] : 0 );
		}
		if ( $ok ) {
			$md  = strtolower( isset( $p['medio'] ) ? (string) $p['medio'] : '' );
			$pct = preg_match( '/mercado ?libre/', $md ) ? ( isset( $cst['comML'] ) ? $cst['comML'] : 13 ) : ( preg_match( '/mercado ?pago/', $md ) ? ( isset( $cst['comMP'] ) ? $cst['comMP'] : 3.19 ) : ( preg_match( '/sumup|tarjeta|d[eé]bito|cr[eé]dito|webpay|flow|transbank/u', $md ) ? ( isset( $cst['comSumUp'] ) ? $cst['comSumUp'] : 0 ) : ( preg_match( '/transfer|efectivo|cash/', $md ) ? 0 : ( isset( $cst['comOtro'] ) ? $cst['comOtro'] : 0 ) ) ) );
			$cp += (float) $p['total'] * (float) $pct / 100;
		}
		if ( $ok ) {
			$costo += $cp;
			$netoc += (float) $p['total'] / 1.19;
		}
	}
	$gastos = 0;
	foreach ( $S['gastos'] as $g ) {
		if ( ! empty( $g['fecha'] ) && $g['fecha'] >= $ini && $g['fecha'] <= $fin ) {
			$gastos += (float) ( isset( $g['total'] ) ? $g['total'] : 0 );
		}
	}
	uasort(
		$prod,
		function ( $a, $b ) {
			return $b[1] <=> $a[1];
		}
	);
	$stock = array();
	foreach ( $S['movs'] as $m ) {
		if ( ! empty( $m['o'] ) ) {
			$stock[ $m['o'] ] = ( isset( $stock[ $m['o'] ] ) ? $stock[ $m['o'] ] : 0 ) + (float) $m['q'];
		}
	}
	$bajos = array();
	foreach ( $inv as $id => $i ) {
		$s   = isset( $stock[ $id ] ) ? $stock[ $id ] : 0;
		$u   = isset( $i['unidad'] ) && 'u' === $i['unidad'];
		$min = (float) ( isset( $i['minimo'] ) ? $i['minimo'] : 0 ) * ( $u ? 1 : 1000 );
		if ( $s <= 0 || ( $min && $s < $min ) ) {
			$bajos[] = $i['nombre'] . ' (' . ( $u ? round( $s ) . ' u.' : number_format( $s / 1000, 2, ',', '.' ) . ' kg' ) . ')';
		}
	}
	$evs    = array_filter(
		$S['eventos'],
		function ( $e ) use ( $ini, $fin ) {
			return ! empty( $e['fecha'] ) && $e['fecha'] >= $ini && $e['fecha'] <= $fin && in_array( isset( $e['estado'] ) ? $e['estado'] : '', array( 'Confirmado', 'Realizado' ), true );
		}
	);
	$margen = $netoc ? ( $netoc - $costo ) / $netoc * 100 : null;
	$fila   = function ( $l, $v ) {
		return '<tr><td style="padding:6px 12px 6px 0;color:#4d686b">' . esc_html( $l ) . '</td><td style="padding:6px 0;text-align:right;font-weight:600;color:#0A2F33">' . esc_html( $v ) . '</td></tr>';
	};
	$nm     = date_i18n( 'F Y', strtotime( $ini ) );
	$h      = '<div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;color:#0A2F33">';
	$h     .= '<div style="background:#3ED5D7;border-radius:18px;padding:18px 22px;margin-bottom:18px"><b style="font-size:20px">Tabi Coffee · Reporte de ' . esc_html( $nm ) . '</b></div>';
	$h     .= '<p style="font-size:26px;font-weight:700;margin:0 0 4px;color:#0E6F75">' . tabi_erp_clp( $ventas ) . ' en ventas</p><p style="margin:0 0 16px;color:#4d686b">' . count( $peds ) . ' pedidos, ' . $web . ' desde la web</p>';
	$h     .= '<table style="width:100%;border-collapse:collapse;font-size:14px">';
	$h     .= $fila( 'Ticket promedio', count( $peds ) ? tabi_erp_clp( $ventas / count( $peds ) ) : '—' );
	$h     .= $fila( 'Gastos registrados', tabi_erp_clp( $gastos ) );
	$h     .= $fila( 'Resultado (ventas − gastos)', tabi_erp_clp( $ventas - $gastos ) );
	$h     .= $fila( 'Costo de lo vendido (café, envase, etiqueta, empaque y comisiones)', $netoc ? tabi_erp_clp( $costo ) : 'sin datos de costo' );
	$h     .= $fila( 'Margen bruto (sin IVA)', null === $margen ? '—' : round( $margen ) . ' %' );
	$h     .= $fila( 'Eventos confirmados o realizados', (string) count( $evs ) );
	$h     .= '</table>';
	$h     .= '<h3 style="color:#0E6F75;margin:22px 0 8px">Más vendido</h3><table style="width:100%;border-collapse:collapse;font-size:14px">';
	foreach ( array_slice( $prod, 0, 6, true ) as $n => $v ) {
		$h .= $fila( $n . ' · ' . round( $v[0] ) . ' u.', tabi_erp_clp( $v[1] ) );
	}
	$h .= '</table>';
	$h .= '<h3 style="color:#0E6F75;margin:22px 0 8px">Para reponer</h3><p style="font-size:14px">' . ( $bajos ? esc_html( implode( ', ', $bajos ) ) : 'Todo sobre el mínimo.' ) . '</p>';
	$h .= '<p style="margin-top:24px"><a href="' . esc_url( admin_url( 'admin.php?page=tabi-erp#dashboard' ) ) . '" style="background:#0E7C83;color:#fff;padding:10px 18px;border-radius:30px;text-decoration:none">Abrir el ERP</a></p>';
	$h .= '<p style="font-size:12px;color:#4d686b">Reporte automático de Tabi ERP. Montos con IVA salvo el margen bruto.</p></div>';
	return $h;
}

function tabi_erp_reporte_enviar( $mes = '' ) {
	$cfg = tabi_erp_ajuste( 'costos' );
	$to  = ! empty( $cfg['reporteEmail'] ) ? $cfg['reporteEmail'] : get_option( 'admin_email' );
	if ( '' === $mes ) {
		$mes = wp_date( 'Y-m', strtotime( 'first day of last month', current_time( 'timestamp' ) ) );
	}
	$ok = wp_mail( $to, 'Tabi Coffee · Reporte de ' . date_i18n( 'F Y', strtotime( $mes . '-01' ) ), tabi_erp_reporte_html( $mes ), array( 'Content-Type: text/html; charset=UTF-8' ) );
	return array(
		'ok'  => (bool) $ok,
		'to'  => $to,
		'mes' => $mes,
	);
}

// Tareas programadas: respaldo semanal y reporte mensual (se revisa a diario).
add_filter(
	'cron_schedules',
	function ( $s ) {
		$s['tabi_semanal'] = array(
			'interval' => WEEK_IN_SECONDS,
			'display'  => 'Semanal (Tabi ERP)',
		);
		return $s;
	}
);
add_action(
	'init',
	function () {
		if ( ! wp_next_scheduled( 'tabi_erp_respaldo_cron' ) ) {
			wp_schedule_event( time() + 300, 'tabi_semanal', 'tabi_erp_respaldo_cron' );
		}
		if ( ! wp_next_scheduled( 'tabi_erp_diario_cron' ) ) {
			wp_schedule_event( time() + 600, 'daily', 'tabi_erp_diario_cron' );
		}
	}
);
add_action(
	'tabi_erp_respaldo_cron',
	function () {
		$c = get_option( 'tabi_erp_respaldo', array() );
		if ( is_array( $c ) && ! empty( $c['activo'] ) ) {
			tabi_erp_respaldo_ahora();
		}
	}
);
add_action(
	'tabi_erp_diario_cron',
	function () {
		$cfg = tabi_erp_ajuste( 'costos' );
		if ( empty( $cfg['reporteOn'] ) ) {
			return;
		}
		$mes = wp_date( 'Y-m', strtotime( 'first day of last month', current_time( 'timestamp' ) ) );
		if ( get_option( 'tabi_erp_reporte_ultimo' ) === $mes ) {
			return;
		}
		$r = tabi_erp_reporte_enviar( $mes );
		if ( $r['ok'] ) {
			update_option( 'tabi_erp_reporte_ultimo', $mes, false );
		}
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
		if ( 'check' === $k && is_array( $v ) ) {
			$out[ $k ] = array();
			foreach ( array_slice( $v, 0, 80 ) as $l ) {
				if ( is_array( $l ) ) {
					$out[ $k ][] = array(
						'i'  => isset( $l['i'] ) ? sanitize_text_field( $l['i'] ) : '',
						'c'  => isset( $l['c'] ) ? sanitize_text_field( $l['c'] ) : '',
						'ok' => ! empty( $l['ok'] ),
					);
				}
			}
			continue;
		}
		if ( 'items' === $k && is_array( $v ) ) {
			$out[ $k ] = array();
			foreach ( array_slice( $v, 0, 60 ) as $l ) {
				if ( is_array( $l ) ) {
					$out[ $k ][] = array(
						'pid' => isset( $l['pid'] ) ? (int) $l['pid'] : 0,
						'n'   => isset( $l['n'] ) ? sanitize_text_field( $l['n'] ) : '',
						'q'   => isset( $l['q'] ) ? (float) $l['q'] : 0,
						't'   => isset( $l['t'] ) ? (int) $l['t'] : 0,
						'g'   => isset( $l['g'] ) ? (int) $l['g'] : 0,
						'mol' => isset( $l['mol'] ) ? sanitize_text_field( $l['mol'] ) : '',
					);
				}
			}
		} elseif ( is_null( $v ) || is_bool( $v ) || is_int( $v ) || is_float( $v ) ) {
			$out[ $k ] = $v;
		} elseif ( 'adj' === $k && is_string( $v ) ) {
			$out[ $k ] = tabi_erp_adj_clean( $v );
		} elseif ( is_string( $v ) ) {
			$out[ $k ] = sanitize_textarea_field( $v );
		}
	}
	return $out;
}

/* ------------------------------------------------------------------ */
/* Adjuntos (respaldo de facturas, boletas y F29)                      */
/* ------------------------------------------------------------------ */
function tabi_erp_docs_dir() {
	$up  = wp_upload_dir();
	$dir = trailingslashit( $up['basedir'] ) . 'tabi-erp-docs';
	if ( ! is_dir( $dir ) ) {
		wp_mkdir_p( $dir );
	}
	if ( ! file_exists( $dir . '/.htaccess' ) ) {
		file_put_contents( $dir . '/.htaccess', "Require all denied\nDeny from all\n" );
	}
	if ( ! file_exists( $dir . '/index.php' ) ) {
		file_put_contents( $dir . '/index.php', "<?php // Silence is golden.\n" );
	}
	return $dir;
}

function tabi_erp_adj_clean( $json ) {
	$a   = json_decode( $json, true );
	$out = array();
	foreach ( is_array( $a ) ? array_slice( $a, 0, 20 ) : array() as $x ) {
		if ( is_array( $x ) && isset( $x['f'] ) && preg_match( '#^\d{4}/[A-Za-z0-9._-]{1,180}$#', (string) $x['f'] ) ) {
			$out[] = array(
				'f' => (string) $x['f'],
				'n' => isset( $x['n'] ) ? sanitize_file_name( (string) $x['n'] ) : '',
			);
		}
	}
	return $out ? wp_json_encode( $out ) : '';
}

function tabi_erp_adj_ext() {
	return array( 'pdf', 'jpg', 'jpeg', 'png', 'webp', 'heic', 'xml' );
}

add_action(
	'admin_post_tabi_erp_doc',
	function () {
		if ( ! tabi_erp_can() || ! wp_verify_nonce( isset( $_GET['_wpnonce'] ) ? sanitize_text_field( wp_unslash( $_GET['_wpnonce'] ) ) : '', 'tabi_erp_doc' ) ) {
			wp_die( 'Sin permiso', '', array( 'response' => 403 ) );
		}
		$f = isset( $_GET['f'] ) ? (string) wp_unslash( $_GET['f'] ) : '';
		if ( ! preg_match( '#^\d{4}/[A-Za-z0-9._-]{1,180}$#', $f ) ) {
			wp_die( 'Archivo no válido', '', array( 'response' => 400 ) );
		}
		$path = tabi_erp_docs_dir() . '/' . $f;
		if ( ! is_file( $path ) ) {
			wp_die( 'No se encontró el archivo', '', array( 'response' => 404 ) );
		}
		$ext   = strtolower( pathinfo( $path, PATHINFO_EXTENSION ) );
		$types = array( 'pdf' => 'application/pdf', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'heic' => 'image/heic', 'xml' => 'text/plain; charset=utf-8' );
		nocache_headers();
		header( 'Content-Type: ' . ( isset( $types[ $ext ] ) ? $types[ $ext ] : 'application/octet-stream' ) );
		header( 'Content-Disposition: inline; filename="' . preg_replace( '/^[A-Za-z0-9]{12}-/', '', basename( $path ) ) . '"' );
		header( 'X-Content-Type-Options: nosniff' );
		header( 'Content-Length: ' . filesize( $path ) );
		readfile( $path );
		exit;
	}
);

add_action(
	'rest_api_init',
	function () {
		$ns   = 'tabi-erp/v1';
		$perm = 'tabi_erp_can';

		register_rest_route(
			$ns,
			'/adjunto',
			array(
				'methods'             => 'POST',
				'permission_callback' => $perm,
				'callback'            => function ( WP_REST_Request $req ) {
					$files = $req->get_file_params();
					$f     = isset( $files['file'] ) ? $files['file'] : null;
					if ( ! $f || ! empty( $f['error'] ) || ! is_uploaded_file( $f['tmp_name'] ) ) {
						return new WP_Error( 'tabi_erp_adj', 'No llegó el archivo', array( 'status' => 400 ) );
					}
					if ( $f['size'] > 10 * 1024 * 1024 ) {
						return new WP_Error( 'tabi_erp_adj', 'El archivo pesa más de 10 MB', array( 'status' => 400 ) );
					}
					$name = sanitize_file_name( $f['name'] );
					$ext  = strtolower( pathinfo( $name, PATHINFO_EXTENSION ) );
					if ( ! in_array( $ext, tabi_erp_adj_ext(), true ) ) {
						return new WP_Error( 'tabi_erp_adj', 'Solo PDF, imágenes o XML', array( 'status' => 400 ) );
					}
					$base = preg_replace( '/[^A-Za-z0-9._-]/', '-', pathinfo( $name, PATHINFO_FILENAME ) );
					$base = substr( trim( $base, '.-' ), 0, 120 );
					$sub  = gmdate( 'Y' );
					$dir  = tabi_erp_docs_dir() . '/' . $sub;
					wp_mkdir_p( $dir );
					$file = wp_generate_password( 12, false ) . '-' . ( '' === $base ? 'documento' : $base ) . '.' . $ext;
					if ( ! move_uploaded_file( $f['tmp_name'], $dir . '/' . $file ) ) {
						return new WP_Error( 'tabi_erp_adj', 'No se pudo guardar el archivo', array( 'status' => 500 ) );
					}
					return array(
						'f' => $sub . '/' . $file,
						'n' => $name,
					);
				},
			)
		);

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

		register_rest_route(
			$ns,
			'/recetas',
			array(
				array(
					'methods'             => 'GET',
					'permission_callback' => $perm,
					'callback'            => function () {
						return array(
							'recetas'  => (object) tabi_erp_recetas(),
							'productos' => tabi_erp_productos_tienda(),
						);
					},
				),
				array(
					'methods'             => 'POST',
					'permission_callback' => $perm,
					'callback'            => function ( WP_REST_Request $req ) {
						$in  = $req->get_json_params();
						$in  = isset( $in['recetas'] ) && is_array( $in['recetas'] ) ? $in['recetas'] : array();
						$out = array();
						$id  = function ( $x ) {
							return preg_replace( '/[^A-Za-z0-9_-]/', '', (string) $x );
						};
						foreach ( $in as $pid => $r ) {
							$pid = (int) $pid;
							$t   = isset( $r['t'] ) ? (string) $r['t'] : 'no';
							if ( ! $pid || ! in_array( $t, array( 'origen', 'pack', 'unidad', 'no' ), true ) ) {
								continue;
							}
							$c = array(
								't' => $t,
								'a' => isset( $r['a'] ) ? sanitize_text_field( $r['a'] ) : '',
							);
							if ( 'origen' === $t || 'unidad' === $t ) {
								$c['o'] = $id( isset( $r['o'] ) ? $r['o'] : '' );
								$c['g'] = isset( $r['g'] ) ? (int) $r['g'] : 0;
							}
							if ( 'pack' === $t ) {
								$c['p'] = array();
								foreach ( (array) ( isset( $r['p'] ) ? $r['p'] : array() ) as $part ) {
									if ( ! empty( $part['o'] ) && ! empty( $part['g'] ) ) {
										$c['p'][] = array(
											'o' => $id( $part['o'] ),
											'g' => (int) $part['g'],
										);
									}
								}
							}
							$out[ $pid ] = $c;
						}
						update_option( 'tabi_erp_recetas', $out, false );
						delete_transient( 'tabi_erp_catalogo' );
						return array( 'ok' => true, 'sync' => tabi_erp_sync_woo() );
					},
				),
			)
		);

		register_rest_route(
			$ns,
			'/respaldo',
			array(
				array(
					'methods'             => 'GET',
					'permission_callback' => $perm,
					'callback'            => function () {
						return tabi_erp_respaldo_cfg_public();
					},
				),
				array(
					'methods'             => 'POST',
					'permission_callback' => $perm,
					'callback'            => function ( WP_REST_Request $req ) {
						$in = (array) $req->get_json_params();
						$c  = get_option( 'tabi_erp_respaldo', array() );
						$c  = is_array( $c ) ? $c : array();
						if ( isset( $in['repo'] ) ) {
							$c['repo'] = preg_replace( '/[^A-Za-z0-9_.\/-]/', '', (string) $in['repo'] );
						}
						if ( isset( $in['activo'] ) ) {
							$c['activo'] = (bool) $in['activo'];
						}
						if ( ! empty( $in['token'] ) ) {
							$c['token'] = trim( (string) $in['token'] );
						}
						update_option( 'tabi_erp_respaldo', $c, false );
						return tabi_erp_respaldo_cfg_public();
					},
				),
			)
		);
		register_rest_route(
			$ns,
			'/respaldo/ahora',
			array(
				'methods'             => 'POST',
				'permission_callback' => $perm,
				'callback'            => function () {
					return array( 'resultado' => tabi_erp_respaldo_ahora() );
				},
			)
		);
		register_rest_route(
			$ns,
			'/reporte',
			array(
				array(
					'methods'             => 'GET',
					'permission_callback' => $perm,
					'callback'            => function ( WP_REST_Request $req ) {
						$mes = preg_match( '/^\d{4}-\d{2}$/', (string) $req['mes'] ) ? $req['mes'] : wp_date( 'Y-m' );
						return array( 'html' => tabi_erp_reporte_html( $mes ) );
					},
				),
				array(
					'methods'             => 'POST',
					'permission_callback' => $perm,
					'callback'            => function ( WP_REST_Request $req ) {
						$in  = (array) $req->get_json_params();
						$mes = isset( $in['mes'] ) && preg_match( '/^\d{4}-\d{2}$/', $in['mes'] ) ? $in['mes'] : '';
						return tabi_erp_reporte_enviar( $mes );
					},
				),
			)
		);

		register_rest_route(
			$ns,
			'/blue/config',
			array(
				array(
					'methods'             => 'GET',
					'permission_callback' => $perm,
					'callback'            => function () {
						return tabi_erp_blue_cfg_public();
					},
				),
				array(
					'methods'             => 'POST',
					'permission_callback' => $perm,
					'callback'            => function ( WP_REST_Request $req ) {
						$in  = (array) $req->get_json_params();
						$cfg = get_option( 'tabi_erp_blue_cfg', array() );
						$cfg = is_array( $cfg ) ? $cfg : array();
						foreach ( array( 'entorno', 'cuenta', 'usuario', 'origenDir', 'origenComuna', 'origenTel', 'servicio' ) as $k ) {
							if ( isset( $in[ $k ] ) ) {
								$cfg[ $k ] = sanitize_text_field( $in[ $k ] );
							}
						}
						// Las claves solo se escriben; nunca se devuelven al navegador.
						foreach ( array( 'apikey', 'token' ) as $k ) {
							if ( isset( $in[ $k ] ) && '' !== trim( (string) $in[ $k ] ) ) {
								$cfg[ $k ] = trim( (string) $in[ $k ] );
							}
							if ( ! empty( $in[ 'borrar_' . $k ] ) ) {
								unset( $cfg[ $k ] );
							}
						}
						if ( isset( $in['pesos'] ) && is_array( $in['pesos'] ) ) {
							$cfg['pesos'] = array();
							foreach ( $in['pesos'] as $k => $v ) {
								$cfg['pesos'][ preg_replace( '/[^a-z0-9]/', '', (string) $k ) ] = max( 0, (float) $v );
							}
						}
						update_option( 'tabi_erp_blue_cfg', $cfg, false );
						return tabi_erp_blue_cfg_public();
					},
				),
			)
		);

		register_rest_route(
			$ns,
			'/inv/config',
			array(
				'methods'             => 'POST',
				'permission_callback' => $perm,
				'callback'            => function ( WP_REST_Request $req ) {
					$in = $req->get_json_params();
					if ( isset( $in['sync'] ) ) {
						update_option( 'tabi_erp_inv_sync', $in['sync'] ? 1 : 0 );
					}
					if ( ! get_option( 'tabi_erp_inv_inicio' ) ) {
						update_option( 'tabi_erp_inv_inicio', time() );
					}
					return array( 'ok' => true, 'actualizados' => tabi_erp_sync_woo() );
				},
			)
		);
		$cols = '(?P<col>pedidos|gastos|eventos|iva|clientes|proveedores|ajustes|inv|movs)';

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
						'clientes' => array(),
						'proveedores' => array(),
						'ajustes' => array(),
						'inv'     => array(),
						'movs'    => array(),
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
					$S['recetas'] = (object) tabi_erp_recetas();
					$cat = get_transient( 'tabi_erp_catalogo' );
					if ( ! is_array( $cat ) ) {
						$cat = tabi_erp_catalogo();
						set_transient( 'tabi_erp_catalogo', $cat, 10 * MINUTE_IN_SECONDS );
					}
					$S['catalogo'] = $cat;
					$S['cfg']     = array(
						'sync'   => (bool) get_option( 'tabi_erp_inv_sync' ),
						'inicio' => (int) get_option( 'tabi_erp_inv_inicio', 0 ),
					);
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
						if ( 'pedidos' === $req['col'] && empty( $data['num'] ) ) {
							$prev        = $wpdb->get_var( $wpdb->prepare( 'SELECT data FROM ' . tabi_erp_table() . ' WHERE id = %s', $req['id'] ) ); // phpcs:ignore
							$prev        = $prev ? json_decode( $prev, true ) : array();
							$data['num'] = ! empty( $prev['num'] ) ? $prev['num'] : tabi_erp_next_num();
						}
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
						if ( false === $ok ) {
							return new WP_Error( 'tabi_erp_db', 'No se pudo guardar', array( 'status' => 500 ) );
						}
						if ( 'pedidos' === $req['col'] ) {
							tabi_erp_pedido_movs( $req['id'], $data );
						} elseif ( 'eventos' === $req['col'] ) {
							$kg = isset( $data['cafeKg'] ) ? (float) $data['cafeKg'] : 0;
							tabi_erp_set_movs( 'ev' . $req['id'], ( $kg > 0 && ! empty( $data['cafeO'] ) && 'Cancelado' !== ( isset( $data['estado'] ) ? $data['estado'] : '' ) ) ? array( preg_replace( '/[^A-Za-z0-9_-]/', '', $data['cafeO'] ) => $kg * 1000 ) : array(), isset( $data['fecha'] ) ? $data['fecha'] : '', 'Evento: ' . ( isset( $data['nombre'] ) ? $data['nombre'] : '' ), 'Evento' );
							tabi_erp_sync_woo();
						} elseif ( 'movs' === $req['col'] ) {
							tabi_erp_sync_woo();
						} elseif ( 'inv' === $req['col'] && ! get_option( 'tabi_erp_inv_inicio' ) ) {
							update_option( 'tabi_erp_inv_inicio', time() );
						}
						return array( 'ok' => true, 'num' => isset( $data['num'] ) ? $data['num'] : '' );
					},
				),
				array(
					'methods'             => 'DELETE',
					'permission_callback' => $perm,
					'callback'            => function ( WP_REST_Request $req ) {
						global $wpdb;
						$wpdb->delete( tabi_erp_table(), array( 'id' => $req['id'], 'col' => $req['col'] ), array( '%s', '%s' ) );
						if ( 'pedidos' === $req['col'] ) {
							tabi_erp_pedido_movs( $req['id'], null );
						} elseif ( 'eventos' === $req['col'] ) {
							tabi_erp_set_movs( 'ev' . $req['id'], array(), '', '' );
							tabi_erp_sync_woo();
						} elseif ( 'movs' === $req['col'] ) {
							tabi_erp_sync_woo();
						}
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
