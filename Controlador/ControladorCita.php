<?php
// Evitar que los errores PHP se impriman dentro de la respuesta JSON.
error_reporting(E_ALL);
ini_set('display_errors', 0);

header("Content-Type: application/json; charset=UTF-8");

require_once("../Modelo/crud.php");

try {
    $db = new Database();
    $opc = isset($_POST['opc']) ? $_POST['opc'] : '';

    switch ($opc) {
        case "create":
        case "add":
            $fecha = isset($_POST['fecha']) ? trim($_POST['fecha']) : '';
            $hora = isset($_POST['hora']) ? trim($_POST['hora']) : '';
            $fechaValida = DateTime::createFromFormat('!Y-m-d', $fecha);
            $horariosAtencion = array();
            for ($minutos = 9 * 60; $minutos <= 15 * 60 + 40; $minutos += 40) {
                $horariosAtencion[] = sprintf('%02d:%02d', intdiv($minutos, 60), $minutos % 60);
            }

            if (!$fechaValida || $fechaValida->format('Y-m-d') !== $fecha || !in_array($hora, $horariosAtencion, true)) {
                http_response_code(400);
                echo json_encode(array(
                    "success" => false,
                    "message" => "Selecciona una fecha y un horario válido entre las 09:00 y las 15:40."
                ));
                break;
            }

            $ahoraMexico = new DateTimeImmutable('now', new DateTimeZone('America/Mexico_City'));
            if ($fecha < $ahoraMexico->format('Y-m-d')) {
                http_response_code(400);
                echo json_encode(array(
                    "success" => false,
                    "message" => "No puedes agendar una cita en una fecha pasada."
                ));
                break;
            }

            if ($fecha === $ahoraMexico->format('Y-m-d') && $hora <= $ahoraMexico->format('H:i')) {
                http_response_code(400);
                echo json_encode(array(
                    "success" => false,
                    "message" => "Ese horario ya pasó. Selecciona una hora disponible."
                ));
                break;
            }

            $idMascota = isset($_POST['id_mascota']) ? trim($_POST['id_mascota']) : '';
            if ($idMascota === '') {
                http_response_code(400);
                echo json_encode(array("success" => false, "message" => "Selecciona una mascota."));
                break;
            }

            $stmtMascota = $db->conexion()->prepare("SELECT correo_tutor FROM mascota WHERE id_mascota = ?");
            $stmtMascota->bind_param('s', $idMascota);
            $stmtMascota->execute();
            $mascotaSeleccionada = $stmtMascota->get_result()->fetch_assoc();
            $stmtMascota->close();
            if (!$mascotaSeleccionada) {
                http_response_code(400);
                echo json_encode(array("success" => false, "message" => "La mascota seleccionada ya no existe."));
                break;
            }

            $citaExistente = $db->read("cita", "fecha = '$fecha' AND hora LIKE '$hora%'");
            if ($citaExistente && count($citaExistente) > 0) {
                http_response_code(409);
                echo json_encode(array(
                    "success" => false,
                    "message" => "Ese horario ya está ocupado. Elige otro turno."
                ));
                break;
            }

            // Generar autoincrementable C001, C002...
            $datos = $db->read("cita", "1 ORDER BY id_cita DESC LIMIT 1");

            if ($datos && count($datos) > 0) {
                $ultimo = $datos[0]['id_cita'];
                $numero = intval(substr($ultimo, 1)) + 1;
                $nuevoId = "C" . str_pad($numero, 3, "0", STR_PAD_LEFT);
            } else {
                $nuevoId = "C001";
            }

            $res = $db->create("cita", array(
                "id_cita"            => $nuevoId,
                "fecha"              => $fecha,
                "hora"               => $hora,
                "id_mascota"         => $idMascota,
                "procedimiento"      => $_POST['procedimiento'],
                "correo_tutor"       => $mascotaSeleccionada['correo_tutor'],
                "correo_veterinario" => null
            ));

            echo json_encode(array(
                "success" => (bool)$res,
                "message" => $res ? "Cita agendada correctamente" : "Error al registrar la cita en la base de datos",
                "id_cita" => $nuevoId
            ));
            break;

        case "listar":
            $sql = "SELECT c.id_cita, c.fecha, c.hora, c.procedimiento, c.id_mascota,
                           COALESCE(NULLIF(m.nom_mascota, ''), 'Mascota no asignada') AS nom_mascota,
                           COALESCE(NULLIF(TRIM(CONCAT_WS(' ', u.nombre, u.apellido_paterno, u.apellido_materno)), ''), 'Tutor sin nombre registrado') AS nom_tutor
                    FROM cita c
                    LEFT JOIN mascota m ON m.id_mascota = c.id_mascota
                    LEFT JOIN tutor t ON t.correo_tutor = COALESCE(m.correo_tutor, c.correo_tutor)
                    LEFT JOIN usuarios u ON u.id_usuario = t.id_usuario
                    ORDER BY c.fecha ASC, c.hora ASC";
            $citas = $db->readCustom($sql);
            echo json_encode($citas ? $citas : array());
            break;

        case "disponibilidad":
            $citas = $db->read("cita", "1 ORDER BY fecha ASC, hora ASC");
            $horariosOcupados = array();
            if ($citas) {
                foreach ($citas as $cita) {
                    $horariosOcupados[] = array(
                        "fecha" => $cita["fecha"],
                        "hora" => $cita["hora"]
                    );
                }
            }
            echo json_encode($horariosOcupados);
            break;

        case "delete":
            $id_cita = isset($_POST['id_cita']) ? trim($_POST['id_cita']) : '';
            if ($id_cita === '' || !preg_match('/^[A-Za-z0-9_-]+$/', $id_cita)) {
                echo json_encode(array(
                    "success" => false,
                    "message" => "El ID de la cita no es válido."
                ));
                break;
            }

            $existente = $db->read("cita", "id_cita = '$id_cita'");
            if (!$existente || count($existente) === 0) {
                echo json_encode(array(
                    "success" => false,
                    "message" => "La cita ya no existe o fue cancelada anteriormente."
                ));
                break;
            }

            $res = $db->delete("cita", "id_cita = '$id_cita'");

            echo json_encode(array(
                "success" => (bool)$res,
                "message" => $res ? "Cita eliminada correctamente" : "Error al eliminar la cita"
            ));
            break;

        default:
            echo json_encode(array("success" => false, "message" => "Operación no válida"));
            break;
    }
} catch (Throwable $e) {
    error_log('Error al procesar cita: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(array(
        "success" => false,
        "message" => "No se pudo procesar la cita. Verifica la conexión a la base de datos y que esté aplicada la migración de mascota."
    ));
}
?>
