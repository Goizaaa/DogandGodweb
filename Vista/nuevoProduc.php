<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Agregar producto</title>
    <link rel="stylesheet" href="../css/CssGlobal.css?v=20261022-1">
    <script src="../Controlador/nuevoProduc.js?v=20261204-1" defer></script>
</head>
<body class="vista-inventario">

<header>
    
        <!--encabezado-->
        <?php include_once("include/header.php") ?>
        <!--fin encabezado-->

    </header>

    <form action="" id="AgregarProducto" class="AgregarProducto">
        <label for="NewProducto"> Nombre del producto: </label>
        <input type="text" name="NewProducto" id="NewProducto" required>

        <label for="NewCategoria"> Categoria del producto: </label>
        <select name="NewCategoria" id="NewCategoria" required>
            <option value="">Selecciona una categoría</option>
            <option value="Alimento">Alimento</option>
            <option value="Medicamento">Medicamento</option>
            <option value="Accesorio">Accesorio</option>
            <option value="Higiene">Higiene</option>
            <option value="Suplemento">Suplemento</option>
        </select>

        <label for="NewPrecio">Precio:</label>
            <div class="input-moneda">
                <span>$</span>
        <input type="number" step="0.01" min="0" name="NewPrecio" id="NewPrecio" placeholder="0.00" required>
            </div>

        <label for="NewMarca"> Marca: </label>
        <input type="text" name="NewMarca" id="NewMarca" required>

        <label for="NewCantidad"> Cantidad: </label>
        <input type="number" min="0" step="1" name="NewCantidad" id="NewCantidad" required>

        <label for="NewCosto">Costo:</label>
            <div class="input-moneda">
                <span>$</span>
        <input type="number" step="0.01" min="0" name="NewCosto" id="NewCosto" placeholder="0.00" required>
        </div>

        <div class="botones-editar">
            <button class="boton-editarE" type="submit">Agregar Producto</button>
            <button class="boton-agregarE" id="cancelar-agregar-producto" type="button">Cancelar</button>
        </div>
    </form>


<footer>
    <p> </p>
</footer>


    
</body>
</html>
