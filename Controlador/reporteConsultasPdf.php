<?php
ob_start();
require(__DIR__ . '/../fpdf/fpdf.php');

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || empty($_POST['mascota'])) {
    die('Acceso no válido o faltan datos de la mascota.');
}

$mascota = json_decode($_POST['mascota'], true);
$consultas = json_decode($_POST['consultas'] ?? '[]', true);

if (!is_array($mascota)) {
    die('Formato de datos inválido.');
}

function txt($valor) {
    $cadena = ($valor === null || $valor === '') ? '—' : (string)$valor;
    return iconv('UTF-8', 'windows-1252//TRANSLIT', $cadena);
}

class PDF_Consultas extends FPDF {
    public $nombreMascota = '';

    function Header() {
        $this->SetFont('Arial', 'B', 15);
        $this->SetTextColor(33, 37, 41);
        $this->Cell(0, 8, txt('DogandGod - Historial de Consultas Médicas'), 0, 1, 'L');

        $this->SetFont('Arial', '', 9.5);
        $this->SetTextColor(100, 100, 100);
        $this->Cell(0, 5, txt('Paciente: ' . $this->nombreMascota . '   |   Generado el: ' . date('d/m/Y H:i')), 0, 1, 'L');

        $this->SetDrawColor(41, 128, 185);
        $this->SetLineWidth(0.6);
        $this->Line(10, 25, 200, 25);
        $this->Ln(6);
    }

    function Footer() {
        $this->SetY(-15);
        $this->SetFont('Arial', 'I', 8);
        $this->SetTextColor(130, 130, 130);
        $this->Cell(0, 10, txt('Página ') . $this->PageNo() . ' de {nb}', 0, 0, 'C');
    }
}

$pdf = new PDF_Consultas('P', 'mm', 'A4');
$pdf->nombreMascota = $mascota['nom_mascota'] ?? 'Sin nombre';
$pdf->AliasNbPages();
$pdf->AddPage();

//fatos pacie
$pdf->SetFillColor(235, 242, 248);
$pdf->SetTextColor(33, 37, 41);
$pdf->SetFont('Arial', 'B', 10);
$pdf->Cell(0, 7, txt('  DATOS GENERALES DEL PACIENTE'), 0, 1, 'L', true);
$pdf->Ln(1);

$pdf->SetFont('Arial', '', 9);
$pdf->Cell(95, 5.5, txt('Mascota: ' . ($mascota['nom_mascota'] ?? '—')), 0, 0);
$pdf->Cell(95, 5.5, txt('Tutor: ' . ($mascota['nom_tutor'] ?? '—') . ' (Tel: ' . ($mascota['telefono'] ?? '—') . ')'), 0, 1);

$pdf->Cell(95, 5.5, txt('Especie / Raza: ' . ($mascota['especie'] ?? '—') . ' - ' . ($mascota['raza'] ?? '—')), 0, 0);
$pdf->Cell(95, 5.5, txt('Sexo / Esterilizado: ' . ($mascota['sexo'] ?? '—') . ' / ' . ($mascota['esterilizado'] ?? '—')), 0, 1);

$pdf->Cell(95, 5.5, txt('Fecha nacimiento/adopción: ' . ($mascota['fecha_adopcion'] ?? '—')), 0, 0);
$pdf->Cell(95, 5.5, txt('Microchip: ' . ($mascota['NumMicrochip'] ?? '—')), 0, 1);

$pdf->Cell(0, 5.5, txt('Alergias: ' . ($mascota['alergia'] ?? 'Ninguna')), 0, 1);
$pdf->Ln(5);

// consultas
$pdf->SetFont('Arial', 'B', 11);
$pdf->Cell(0, 7, txt('CONSULTAS REALIZADAS (' . count($consultas) . ')'), 0, 1, 'L');
$pdf->Ln(1);

if (empty($consultas)) {
    $pdf->SetFont('Arial', 'I', 10);
    $pdf->Cell(0, 10, txt('No hay consultas registradas para esta mascota.'), 0, 1, 'C');
} else {
    foreach ($consultas as $c) {
        if ($pdf->GetY() > 235) {
            $pdf->AddPage();
        }

        // Encabezado azul 
        $pdf->SetFillColor(41, 128, 185);
        $pdf->SetTextColor(255, 255, 255);
        $pdf->SetFont('Arial', 'B', 9.5);

        $cabecera = sprintf(
            "  Fecha: %s   |   Peso: %s kg   |   Temp: %s °C   |   Frec. cardíaca: %s",
            $c['fecha'] ?? '—',
            $c['peso_consulta'] ?? '—',
            $c['temperatura'] ?? '—',
            $c['datos_ad'] ?? '—'
        );
        $pdf->Cell(0, 7, txt($cabecera), 0, 1, 'L', true);

        // consult
        $pdf->SetTextColor(33, 37, 41);
        $pdf->SetDrawColor(210, 210, 210);
        $pdf->SetLineWidth(0.2);

        $pdf->SetFont('Arial', 'B', 9);
        $pdf->Cell(38, 6, txt('Análisis clínicos:'), 'L', 0);
        $pdf->SetFont('Arial', '', 9);
        $pdf->MultiCell(152, 6, txt($c['analisis_clinicos'] ?? '—'), 'R');

        $pdf->SetFont('Arial', 'B', 9);
        $pdf->Cell(38, 6, txt('Diagnóstico:'), 'L', 0);
        $pdf->SetFont('Arial', '', 9);
        $pdf->MultiCell(152, 6, txt($c['detalles_diagnosticos'] ?? '—'), 'R');

        $pdf->SetFillColor(248, 249, 250);
        $pdf->SetFont('Arial', 'B', 9);
        $pdf->Cell(38, 6, txt('Tratamiento:'), 'LB', 0, 'L', true);
        $pdf->SetFont('Arial', '', 9);

        $tratamiento = sprintf(
            "%s | Dosis: %s | Frecuencia: %s | Periodo: %s al %s",
            $c['nombre_medicamento'] ?? '—',
            $c['dosis'] ?? '—',
            $c['frecuencia_administracion'] ?? '—',
            $c['fecha_inicial'] ?? '—',
            $c['fecha_final'] ?? '—'
        );
        $pdf->MultiCell(152, 6, txt($tratamiento), 'RB', 'L', true);

        $pdf->Ln(4);
    }
}

ob_end_clean();
$nombreArchivo = 'Consultas_' . preg_replace('/[^A-Za-z0-9_-]/', '_', $mascota['nom_mascota'] ?? 'Mascota') . '.pdf';
$pdf->Output('I', $nombreArchivo);
?>