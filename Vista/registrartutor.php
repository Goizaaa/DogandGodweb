<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Registrar Tutor</title>
    <script src="../Controlador/cntrolTutor.js?v=20261202-1"></script>
    <link rel="stylesheet" href="../css/CssGlobal.css?v=20261022-1">
</head>
<body class="vista-formularios">
<header>
    <?php include_once("include/header.php") ?>
</header>
    <main>
        <form class="register-form" id="register-tutor-form">
            <label>Correo Electrónico:</label>
            <input type="email" name="correo_tutor" id="correoTutor" maxlength="100" required>

            <p id="estado-cuenta-tutor" role="status" aria-live="polite">Los nombres y apellidos se cargan desde la cuenta. Captura manualmente el teléfono y la dirección.</p>
            <label>Nombre del tutor:</label>
            <input type="text" name="nom_tutor" id="nomTutor" readonly>

            <label>Apellido Paterno:</label>
            <input type="text" name="app_tutor" id="appTutor" readonly>

            <label>Apellido Materno:</label>
            <input type="text" name="apm_tutor" id="apmTutor" readonly>

            <label>Teléfono:</label>
            <input type="text" name="numtel_tutor" id="numtelTutor" required>

            <label>Dirección:</label>
            <input type="text" name="direccion" id="direccionTutor" required>

            <input type="submit" value="Registrar Tutor">
        </form>
    </main>
</body>
</html>

