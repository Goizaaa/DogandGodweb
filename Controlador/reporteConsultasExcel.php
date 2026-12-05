<?php
ob_start();
require __DIR__ . '/../vendor/autoload.php';

use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;

$id_mascota = $_GET['id_mascota'] ?? '';
$id_mascota = trim((string)$id_mascota, "\"' \t\n\r\0\x0B");

if ($id_mascota === '') {
    die('Falta el parámetro id_mascota.');
}

// Reutilizar tus controladores existentes para obtener los datos en JSON
function obtenerDatosControlador($nombreArchivo, $parametrosPost) {
    $protocolo = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $rutaBase = dirname($_SERVER['SCRIPT_NAME']); // Ejemplo: /DogandGodweb/Controlador
    $url = "{$protocolo}://{$host}{$rutaBase}/{$nombreArchivo}";

    $opciones = [
        'http' => [
            'method'  => 'POST',
            'header'  => "Content-Type: application/x-www-form-urlencoded\r\n",
            'content' => http_build_query($parametrosPost),
            'timeout' => 10
        ]
    ];

    $contexto = stream_context_create($opciones);
    $salidaJson = @file_get_contents($url, false, $contexto);

    return $salidaJson ? json_decode($salidaJson, true) : null;
}

$respMascota = obtenerDatosControlador('modeloHistorial.php', [
    'opc' => 'general',
    'id_mascota' => $id_mascota
]);
$mascota = $respMascota[0] ?? null;

$respConsultas = obtenerDatosControlador('ConsultaControlador.php', [
    'accion' => 'listar_consultas',
    'id_mascota' => $id_mascota
]);
$consultas = ($respConsultas['status'] ?? '') === 'success' ? ($respConsultas['data'] ?? []) : [];

if (!$mascota) {
    die('Mascota no encontrada.');
}

// --- CREAR LIBRO Y HOJA DE CÁLCULO ---
$spreadsheet = new Spreadsheet();
$sheet = $spreadsheet->getActiveSheet();
$sheet->setTitle('Historial Consultas');

// Título principal
$sheet->mergeCells('A1:K1');
$sheet->setCellValue('A1', 'DogandGod - Historial de Consultas Médicas');
$sheet->getStyle('A1')->applyFromArray([
    'font' => ['bold' => true, 'size' => 14, 'color' => ['rgb' => 'FFFFFF']],
    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '2980B9']],
    'alignment' => ['horizontal' => Alignment::HORIZONTAL_LEFT, 'vertical' => Alignment::VERTICAL_CENTER]
]);
$sheet->getRowDimension(1)->setRowHeight(28);

// Datos generales de la mascota (Filas 2 y 3)
$sheet->setCellValue('A2', 'Mascota:');
$sheet->setCellValue('B2', $mascota['nom_mascota'] ?? '—');
$sheet->setCellValue('D2', 'Tutor:');
$sheet->setCellValue('E2', $mascota['nom_tutor'] ?? '—');
$sheet->setCellValue('H2', 'Teléfono:');
$sheet->setCellValue('I2', $mascota['telefono'] ?? '—');

$sheet->setCellValue('A3', 'Especie / Raza:');
$sheet->setCellValue('B3', ($mascota['especie'] ?? '—') . ' - ' . ($mascota['raza'] ?? '—'));
$sheet->setCellValue('D3', 'Sexo / Esterilizado:');
$sheet->setCellValue('E3', ($mascota['sexo'] ?? '—') . ' / ' . ($mascota['esterilizado'] ?? '—'));
$sheet->setCellValue('H3', 'Alergias:');
$sheet->setCellValue('I3', $mascota['alergia'] ?? 'Ninguna');

$sheet->getStyle('A2:A3')->getFont()->setBold(true);
$sheet->getStyle('D2:D3')->getFont()->setBold(true);
$sheet->getStyle('H2:H3')->getFont()->setBold(true);
$sheet->getStyle('A2:K3')->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setRGB('EBF2F8');

// Encabezados de la tabla de consultas (Fila 5)
$encabezados = [
    'Fecha',
    'Peso (kg)',
    'Temperatura (°C)',
    'Frecuencia cardíaca',
    'Análisis clínicos',
    'Diagnóstico',
    'Medicamento',
    'Dosis',
    'Frecuencia de administración',
    'Fecha inicial',
    'Fecha final'
];

$sheet->fromArray($encabezados, null, 'A5');
$sheet->getStyle('A5:K5')->applyFromArray([
    'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '34495E']],
    'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER]
]);
$sheet->getRowDimension(5)->setRowHeight(22);

// Llenar filas de consultas a partir de la fila 6
$filaActual = 6;
if (empty($consultas)) {
    $sheet->mergeCells("A{$filaActual}:K{$filaActual}");
    $sheet->setCellValue("A{$filaActual}", 'No hay consultas registradas para esta mascota.');
    $sheet->getStyle("A{$filaActual}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
} else {
    foreach ($consultas as $c) {
        $datosFila = [
            $c['fecha'] ?? '—',
            $c['peso_consulta'] ?? '—',
            $c['temperatura'] ?? '—',
            $c['datos_ad'] ?? '—',
            $c['analisis_clinicos'] ?? '—',
            $c['detalles_diagnosticos'] ?? '—',
            $c['nombre_medicamento'] ?? '—',
            $c['dosis'] ?? '—',
            $c['frecuencia_administracion'] ?? '—',
            $c['fecha_inicial'] ?? '—',
            $c['fecha_final'] ?? '—'
        ];
        $sheet->fromArray($datosFila, null, "A{$filaActual}");
        $filaActual++;
    }

    // Aplicar bordes y ajuste de texto a todas las celdas con datos
    $ultimaFila = $filaActual - 1;
    $sheet->getStyle("A5:K{$ultimaFila}")->applyFromArray([
        'borders' => [
            'allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'CCCCCC']]
        ],
        'alignment' => ['vertical' => Alignment::VERTICAL_TOP, 'wrapText' => true]
    ]);
}

// Ajustar ancho automático de todas las columnas (A a K)
foreach (range('A', 'K') as $columna) {
    $sheet->getColumnDimension($columna)->setAutoSize(true);
}

// Limpiar búfer y enviar descarga en formato .xlsx real
ob_end_clean();
$nombreArchivo = 'Consultas_' . preg_replace('/[^A-Za-z0-9_-]/', '_', $mascota['nom_mascota'] ?? 'Mascota') . '.xlsx';

header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
header('Content-Disposition: attachment;filename="' . $nombreArchivo . '"');
header('Cache-Control: max-age=0');

$writer = new Xlsx($spreadsheet);
$writer->save('php://output');
exit;