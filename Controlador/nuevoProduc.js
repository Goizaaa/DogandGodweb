document.addEventListener("DOMContentLoaded", () => {
    const formulario = document.querySelector("#AgregarProducto");
    const botonGuardar = formulario?.querySelector('[type="submit"]');
    const botonCancelar = document.querySelector("#cancelar-agregar-producto");

    botonCancelar?.addEventListener("click", () => {
        window.location.href = "actualizarInv.php";
    });

    formulario?.addEventListener("submit", async evento => {
        evento.preventDefault();
        if (!formulario.reportValidity()) return;

        const datos = new FormData(formulario);
        datos.append("opc", "agregar");
        if (botonGuardar) botonGuardar.disabled = true;

        try {
            const respuesta = await fetch("../Modelo/modeloInventario.php", {
                method: "POST",
                body: datos
            });
            const resultado = await respuesta.json();
            if (!respuesta.ok || resultado.status !== "success") {
                throw new Error(resultado.message || "No se pudo agregar el producto.");
            }

            if (window.Swal) {
                await Swal.fire({
                    icon: "success",
                    title: "Producto agregado",
                    text: resultado.message
                });
            } else {
                window.alert(resultado.message);
            }
            window.location.href = "actualizarInv.php";
        } catch (error) {
            if (window.Swal) {
                await Swal.fire({
                    icon: "error",
                    title: "No se pudo agregar",
                    text: error.message || "Ocurrió un error al agregar el producto."
                });
            } else {
                window.alert(error.message || "Ocurrió un error al agregar el producto.");
            }
        } finally {
            if (botonGuardar) botonGuardar.disabled = false;
        }
    });
});
