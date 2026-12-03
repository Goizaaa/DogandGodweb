document.addEventListener("DOMContentLoaded", () => {
    const inventarioCanvas = document.getElementById("grafica-inventario-home");
    const citasCanvas = document.getElementById("grafica-citas-home");
    const fechaCitasEl = document.getElementById("fecha-grafica-citas-home");
    if (!inventarioCanvas || !citasCanvas || !window.google?.charts) return;

    const zonaSistema = "America/Mexico_City";
    const horariosAtencion = [];
    for (let minutos = 9 * 60; minutos <= 15 * 60 + 40; minutos += 40) {
        const horas = String(Math.floor(minutos / 60)).padStart(2, "0");
        const resto = String(minutos % 60).padStart(2, "0");
        horariosAtencion.push(`${horas}:${resto}`);
    }

    let graficasListas = false;
    let productos = [];
    let citas = [];
    let inventarioCargado = false;
    let citasCargadas = false;
    let errorInventario = false;
    let errorCitas = false;

    function fechaActualSistema() {
        const partes = new Intl.DateTimeFormat("en-CA", {
            timeZone: zonaSistema,
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(new Date());
        const parte = tipo => partes.find(elemento => elemento.type === tipo)?.value || "";
        return `${parte("year")}-${parte("month")}-${parte("day")}`;
    }

    function minutosActualesSistema() {
        const partes = new Intl.DateTimeFormat("en-US", {
            timeZone: zonaSistema,
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
        }).formatToParts(new Date());
        const parte = tipo => Number(partes.find(elemento => elemento.type === tipo)?.value || 0);
        return parte("hour") * 60 + parte("minute");
    }

    function dibujarInventario() {
        if (!graficasListas) return;
        if (!inventarioCargado) return;
        if (errorInventario) {
            inventarioCanvas.textContent = "No se pudo cargar el inventario.";
            return;
        }

        const porCategoria = new Map();
        productos.forEach(producto => {
            const categoria = String(producto.categoria_prod || "Sin categoría").trim() || "Sin categoría";
            const existencia = Number(producto.stock_prod) || 0;
            porCategoria.set(categoria, (porCategoria.get(categoria) || 0) + existencia);
        });
        const filas = [...porCategoria.entries()].filter(([, existencia]) => existencia > 0);
        if (!filas.length) {
            inventarioCanvas.textContent = "No hay existencias para mostrar.";
            return;
        }

        const datos = google.visualization.arrayToDataTable([
            ["Categoría", "Unidades en existencia"],
            ...filas
        ]);
        new google.visualization.PieChart(inventarioCanvas).draw(datos, {
            title: "Unidades en existencia por categoría",
            pieHole: 0.4,
            width: inventarioCanvas.clientWidth,
            height: 340,
            chartArea: { width: "90%", height: "76%" },
            legend: { position: "bottom" },
            colors: ["#1769aa", "#1688b5", "#5b6ce8", "#18a999", "#f0a44b", "#b26ad4"]
        });
    }

    function dibujarCitasDeHoy() {
        if (!graficasListas) return;
        if (!citasCargadas) return;
        const hoy = fechaActualSistema();
        fechaCitasEl.textContent = new Intl.DateTimeFormat("es-MX", {
            dateStyle: "full",
            timeZone: zonaSistema
        }).format(new Date());
        if (errorCitas) {
            citasCanvas.textContent = "No se pudo cargar la agenda de hoy.";
            return;
        }

        const minutosAhora = minutosActualesSistema();
        const citasDeHoy = citas.filter(cita => String(cita.fecha || "").slice(0, 10) === hoy);
        const horasOcupadas = new Set(citasDeHoy
            .map(cita => String(cita.hora || "").slice(0, 5))
            .filter(hora => horariosAtencion.includes(hora)));
        const citasPasadas = citasDeHoy.filter(cita => {
            const coincidencia = String(cita.hora || "").match(/^(\d{1,2}):(\d{2})/);
            if (!coincidencia) return false;
            return Number(coincidencia[1]) * 60 + Number(coincidencia[2]) <= minutosAhora;
        }).length;
        const citasPendientes = citasDeHoy.length - citasPasadas;
        const horasLibres = horariosAtencion.length - horasOcupadas.size;
        const datos = google.visualization.arrayToDataTable([
            ["Estado", "Cantidad"],
            ["Citas pendientes", citasPendientes],
            ["Horas libres", horasLibres],
            ["Citas que ya pasaron", citasPasadas]
        ]);
        new google.visualization.PieChart(citasCanvas).draw(datos, {
            title: "Estado de la agenda de hoy",
            pieHole: 0.4,
            width: citasCanvas.clientWidth,
            height: 340,
            chartArea: { width: "90%", height: "76%" },
            legend: { position: "bottom" },
            pieSliceText: "value",
            colors: ["#e7a83e", "#18a999", "#6c5ce7"]
        });
    }

    function dibujarGraficas() {
        dibujarInventario();
        dibujarCitasDeHoy();
    }

    async function cargarInventario() {
        const valores = new FormData();
        valores.append("opc", "buscar");
        try {
            const respuesta = await fetch("../Modelo/modeloInventario.php", { method: "POST", body: valores });
            if (!respuesta.ok) throw new Error("No se pudo consultar el inventario.");
            const datos = await respuesta.json();
            if (!Array.isArray(datos)) throw new Error("El inventario tiene un formato de respuesta inválido.");
            productos = datos;
            errorInventario = false;
        } catch (error) {
            console.error("Error al cargar la gráfica del inventario:", error);
            errorInventario = true;
        }
        inventarioCargado = true;
        dibujarInventario();
    }

    async function cargarCitas() {
        const valores = new FormData();
        valores.append("opc", "disponibilidad");
        try {
            const respuesta = await fetch("../Controlador/ControladorCita.php", { method: "POST", body: valores });
            if (!respuesta.ok) throw new Error("No se pudo consultar la agenda.");
            const datos = await respuesta.json();
            if (!Array.isArray(datos)) throw new Error("La agenda tiene un formato de respuesta inválido.");
            citas = datos;
            errorCitas = false;
        } catch (error) {
            console.error("Error al cargar la gráfica de citas:", error);
            errorCitas = true;
        }
        citasCargadas = true;
        dibujarCitasDeHoy();
    }

    google.charts.load("current", { packages: ["corechart"] });
    google.charts.setOnLoadCallback(() => {
        graficasListas = true;
        dibujarGraficas();
    });

    cargarInventario();
    cargarCitas();
    window.setInterval(cargarCitas, 60000);
    let temporizadorResize = 0;
    window.addEventListener("resize", () => {
        window.clearTimeout(temporizadorResize);
        temporizadorResize = window.setTimeout(dibujarGraficas, 180);
    });
});
