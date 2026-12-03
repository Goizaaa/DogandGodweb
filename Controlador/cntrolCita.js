document.addEventListener("DOMContentLoaded", () => {
    const frmAgregarCita = document.querySelector("#frmAgregarCita");
    const monthYearEl = document.getElementById("month-year");
    const daysEl = document.getElementById("days");
    const prevMonthBtn = document.getElementById("prev-month");
    const nextMonthBtn = document.getElementById("next-month");
    const todayBtn = document.getElementById("today-btn");
    const eventDateEl = document.getElementById("event-date");
    const eventListEl = document.getElementById("event-list");
    const graficaCitasEl = document.getElementById("grafica-resumen-citas");
    const fechaCitaInput = document.getElementById("fecha");
    const fechaVisualEl = document.getElementById("fecha-visible");
    const horaCitaSelect = document.getElementById("hora");
    const buscarMascotaInput = document.getElementById("buscar-mascota");
    const mascotaSelect = document.getElementById("id_mascota");
    const modalAgregarCita = document.getElementById("modal-agregar-cita");
    const abrirModalCitaBtn = document.getElementById("abrir-modal-cita");
    const cerrarModalCitaBtn = document.getElementById("cerrar-modal-cita");
    const cancelarModalCitaBtn = document.getElementById("cancelar-modal-cita");
    const vistaCliente = document.body.dataset.vista === "cliente";

    let citas = [];
    let mascotas = [];
    let mascotasCargadas = false;
    let graficasListas = false;
    let currentDate = new Date();
    currentDate.setDate(1);
    let selectedDate = null;
    const formatoFecha = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const formatoMes = new Intl.DateTimeFormat("es-MX", { month: "long", year: "numeric" });

    const horariosAtencion = [];
    for (let minutos = 9 * 60; minutos <= 15 * 60 + 40; minutos += 40) {
        const hora = String(Math.floor(minutos / 60)).padStart(2, "0");
        const minuto = String(minutos % 60).padStart(2, "0");
        horariosAtencion.push(`${hora}:${minuto}`);
    }

    function formatoHora12(hora) {
        const coincidencia = String(hora || "").match(/^(\d{1,2}):(\d{2})/);
        if (!coincidencia) return "Sin hora";
        const horas24 = Number(coincidencia[1]);
        const horas12 = horas24 % 12 || 12;
        const periodo = horas24 < 12 ? "a. m." : "p. m.";
        return `${horas12}:${coincidencia[2]} ${periodo}`;
    }

    function pintarMascotas(filtro = "") {
        if (!mascotaSelect) return;
        const busqueda = filtro.trim().toLocaleLowerCase("es-MX");
        const seleccionAnterior = mascotaSelect.value;
        const coincidencias = mascotas.filter(mascota =>
            String(mascota.nom_mascota || "").toLocaleLowerCase("es-MX").includes(busqueda)
        );
        mascotaSelect.replaceChildren(new Option("Selecciona una mascota", ""));

        if (!coincidencias.length) {
            const mensaje = !mascotasCargadas
                ? "Cargando mascotas…"
                : (mascotas.length ? "No se encontraron mascotas" : "No hay mascotas registradas");
            mascotaSelect.add(new Option(mensaje, ""));
            return;
        }

        coincidencias.forEach(mascota => {
            const nombre = mascota.nom_mascota || "Mascota sin nombre";
            const tutor = mascota.nom_tutor || "Sin tutor registrado";
            mascotaSelect.add(new Option(`${nombre} · Tutor: ${tutor}`, mascota.id_mascota));
        });
        if (coincidencias.some(mascota => String(mascota.id_mascota) === seleccionAnterior)) {
            mascotaSelect.value = seleccionAnterior;
        }
    }

    async function cargarMascotas() {
        if (!mascotaSelect) return;
        try {
            const respuesta = await fetch("../Modelo/modelomascotq.php");
            if (!respuesta.ok) throw new Error("No se pudo consultar la lista de mascotas.");
            const datos = await respuesta.json();
            if (!Array.isArray(datos)) throw new Error("La lista de mascotas no tiene un formato válido.");
            mascotas = datos;
            mascotasCargadas = true;
            pintarMascotas(buscarMascotaInput?.value || "");
        } catch (error) {
            console.error("Error al cargar las mascotas:", error);
            mascotasCargadas = true;
            mascotaSelect.replaceChildren(new Option("No se pudo cargar la lista de mascotas", ""));
        }
    }

    buscarMascotaInput?.addEventListener("input", () => pintarMascotas(buscarMascotaInput.value));
    cargarMascotas();

    if (window.google?.charts && graficaCitasEl) {
        google.charts.load("current", { packages: ["corechart"] });
        google.charts.setOnLoadCallback(() => {
            graficasListas = true;
            if (selectedDate) dibujarGraficaCitas(selectedDate);
        });
    }

    function dibujarGraficaCitas(date) {
        if (!graficaCitasEl) return;
        if (!date) {
            graficaCitasEl.textContent = "Selecciona un día para ver la gráfica.";
            return;
        }
        if (!graficasListas) {
            graficaCitasEl.textContent = "Cargando gráfica…";
            return;
        }

        const clave = claveFecha(date);
        const hoy = claveFecha(new Date());
        const minutosAhora = new Date().getHours() * 60 + new Date().getMinutes();
        const citasDelDia = citasPorFecha().get(clave) || [];
        const horasOcupadas = new Set(citasDelDia
            .map(cita => String(cita.hora || "").slice(0, 5))
            .filter(hora => horariosAtencion.includes(hora)));
        const citasPasadas = citasDelDia.filter(cita => {
            if (clave < hoy) return true;
            if (clave > hoy) return false;
            const coincidenciaHora = String(cita.hora || "").match(/^(\d{1,2}):(\d{2})/);
            if (!coincidenciaHora) return false;
            const minutosCita = Number(coincidenciaHora[1]) * 60 + Number(coincidenciaHora[2]);
            return minutosCita <= minutosAhora;
        }).length;
        const citasPendientes = citasDelDia.length - citasPasadas;
        const horariosLibres = Math.max(0, horariosAtencion.length - horasOcupadas.size);
        const datos = google.visualization.arrayToDataTable([
            ["Estado", "Cantidad"],
            ["Citas pendientes", citasPendientes],
            ["Horas libres", horariosLibres],
            ["Citas que ya pasaron", citasPasadas]
        ]);
        const grafica = new google.visualization.PieChart(graficaCitasEl);
        grafica.draw(datos, {
            title: "Estado de las citas",
            pieHole: 0.4,
            width: graficaCitasEl.clientWidth,
            height: 330,
            chartArea: { width: "90%", height: "75%" },
            legend: { position: "bottom" },
            pieSliceText: "value",
            colors: ["#e7a83e", "#18a999", "#6c5ce7"]
        });
    }

    let temporizadorRedimensionGrafica = 0;
    window.addEventListener("resize", () => {
        window.clearTimeout(temporizadorRedimensionGrafica);
        temporizadorRedimensionGrafica = window.setTimeout(() => {
            if (selectedDate) dibujarGraficaCitas(selectedDate);
        }, 150);
    });
    window.setInterval(() => {
        if (selectedDate && claveFecha(selectedDate) === claveFecha(new Date())) {
            dibujarGraficaCitas(selectedDate);
        }
        if (modalAgregarCita?.open) cargarCitas();
    }, 60000);

    function claveFecha(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function actualizarFechaMinima() {
        if (!fechaCitaInput) return;
        const hoy = claveFecha(new Date());
        fechaCitaInput.min = hoy;
        if (fechaVisualEl) fechaVisualEl.min = hoy;
        if (fechaCitaInput.value && fechaCitaInput.value < hoy) {
            fechaCitaInput.value = "";
            if (fechaVisualEl) fechaVisualEl.value = "";
            actualizarHorariosDisponibles();
        }
    }

    function sincronizarFechaFormulario(date) {
        if (!fechaCitaInput) return;
        if (!date) {
            fechaCitaInput.value = "";
            if (fechaVisualEl) fechaVisualEl.value = "";
        } else {
            fechaCitaInput.value = claveFecha(date);
            if (fechaVisualEl) fechaVisualEl.value = claveFecha(date);
        }
        actualizarHorariosDisponibles();
    }

    function fechaDeCita(fecha) {
        const coincidencia = String(fecha || "").match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (!coincidencia) return null;
        return new Date(Number(coincidencia[1]), Number(coincidencia[2]) - 1, Number(coincidencia[3]));
    }

    function actualizarHorariosDisponibles() {
        if (!horaCitaSelect) return;
        const fechaSeleccionada = fechaCitaInput ? fechaCitaInput.value : "";
        const seleccionAnterior = horaCitaSelect.value;
        const ocupadas = new Set(citas
            .filter(cita => {
                const fecha = fechaDeCita(cita.fecha);
                return fecha && claveFecha(fecha) === fechaSeleccionada;
            })
            .map(cita => String(cita.hora || "").slice(0, 5)));
        const hoy = claveFecha(new Date());
        const minutosAhora = new Date().getHours() * 60 + new Date().getMinutes();
        const noDisponibles = new Set(ocupadas);

        horaCitaSelect.replaceChildren();
        const indicacion = document.createElement("option");
        indicacion.value = "";
        indicacion.textContent = "Selecciona un horario";
        horaCitaSelect.appendChild(indicacion);

        horariosAtencion.forEach(hora => {
            const opcion = document.createElement("option");
            opcion.value = hora;
            const [horas, minutos] = hora.split(":").map(Number);
            const yaPaso = fechaSeleccionada === hoy && horas * 60 + minutos <= minutosAhora;
            if (yaPaso) noDisponibles.add(hora);
            opcion.disabled = noDisponibles.has(hora);
            opcion.textContent = ocupadas.has(hora)
                ? `${formatoHora12(hora)} · Ocupado`
                : (yaPaso ? `${formatoHora12(hora)} · No disponible (hora pasada)` : formatoHora12(hora));
            horaCitaSelect.appendChild(opcion);
        });

        if (seleccionAnterior && !noDisponibles.has(seleccionAnterior)) horaCitaSelect.value = seleccionAnterior;
        else horaCitaSelect.value = "";
    }

    function citasPorFecha() {
        return citas.reduce((grupos, cita) => {
            const fecha = fechaDeCita(cita.fecha);
            if (!fecha) return grupos;
            const clave = claveFecha(fecha);
            if (!grupos.has(clave)) grupos.set(clave, []);
            grupos.get(clave).push(cita);
            return grupos;
        }, new Map());
    }

    function limpiarEventos(mensaje) {
        eventListEl.replaceChildren();
        const vacio = document.createElement("div");
        vacio.className = "no-events";
        vacio.textContent = mensaje;
        eventListEl.appendChild(vacio);
    }

    function mostrarCitas(date) {
        const clave = claveFecha(date);
        eventDateEl.textContent = formatoFecha.format(date);
        dibujarGraficaCitas(date);
        eventListEl.replaceChildren();
        const delDia = citasPorFecha().get(clave) || [];
        if (!delDia.length) {
            limpiarEventos("No hay citas agendadas para este día.");
            return;
        }
        delDia.forEach(cita => {
            const item = document.createElement("details");
            item.className = "event-item";
            const resumen = document.createElement("summary");
            resumen.className = "event-summary";
            const punto = document.createElement("span");
            punto.className = "event-color";
            punto.setAttribute("aria-hidden", "true");
            const hora = document.createElement("span");
            hora.className = "event-time";
            hora.textContent = formatoHora12(cita.hora);
            const procedimiento = document.createElement("strong");
            procedimiento.className = "event-procedure";
            procedimiento.textContent = cita.procedimiento || "Cita veterinaria";
            resumen.append(punto, hora, procedimiento);

            const detalle = document.createElement("div");
            detalle.className = "event-details";
            [
                ["ID cita", cita.id_cita],
                ["Fecha", cita.fecha],
                ["Hora", formatoHora12(cita.hora)],
                ["Procedimiento", cita.procedimiento],
                ["Mascota", cita.nom_mascota],
                ["Tutor", cita.nom_tutor]
            ].forEach(([etiqueta, valor]) => {
                const campo = document.createElement("p");
                const nombre = document.createElement("strong");
                nombre.textContent = `${etiqueta}: `;
                campo.append(nombre, document.createTextNode(valor || "—"));
                detalle.appendChild(campo);
            });

            const cancelar = document.createElement("button");
            cancelar.type = "button";
            cancelar.className = "cita-cancelar-btn";
            cancelar.textContent = "Cancelar cita";
            cancelar.addEventListener("click", () => cancelarCita(cita.id_cita, cancelar));
            detalle.appendChild(cancelar);
            item.append(resumen, detalle);
            eventListEl.appendChild(item);
        });
    }

    function mostrarHorariosOcupados(date) {
        const clave = claveFecha(date);
        eventDateEl.textContent = formatoFecha.format(date);
        const ocupadas = [...new Set((citasPorFecha().get(clave) || [])
            .map(cita => String(cita.hora || "").slice(0, 5)))]
            .filter(hora => horariosAtencion.includes(hora))
            .sort();
        eventListEl.replaceChildren();
        if (!ocupadas.length) {
            limpiarEventos("No hay horarios ocupados para este día.");
            return;
        }
        const lista = document.createElement("ul");
        lista.className = "horarios-ocupados-lista";
        ocupadas.forEach(hora => {
            const item = document.createElement("li");
            item.textContent = `${formatoHora12(hora)} · Ocupado`;
            lista.appendChild(item);
        });
        eventListEl.appendChild(lista);
    }

    function renderCalendar() {
        if (!daysEl || !monthYearEl) return;
        monthYearEl.textContent = formatoMes.format(currentDate);
        daysEl.replaceChildren();
        const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1 - firstDay.getDay());
        const grupos = citasPorFecha();
        const hoy = claveFecha(new Date());
        for (let indice = 0; indice < 42; indice++) {
            const fecha = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + indice);
            const clave = claveFecha(fecha);
            const boton = document.createElement("button");
            boton.type = "button";
            boton.className = "day";
            boton.textContent = String(fecha.getDate());
            boton.dataset.date = clave;
            boton.setAttribute("aria-label", formatoFecha.format(fecha));
            if (fecha.getMonth() !== currentDate.getMonth()) boton.classList.add("other-month");
            if (clave === hoy) boton.classList.add("today");
            if (selectedDate && clave === claveFecha(selectedDate)) boton.classList.add("selected");
            if (vistaCliente) {
                const ocupadas = new Set((grupos.get(clave) || [])
                    .map(cita => String(cita.hora || "").slice(0, 5))
                    .filter(hora => horariosAtencion.includes(hora)));
                if (ocupadas.size === horariosAtencion.length) boton.classList.add("fully-booked");
            } else if (grupos.has(clave)) {
                boton.classList.add("has-events");
            }
            if (clave === hoy) boton.setAttribute("aria-current", "date");
            if (selectedDate && clave === claveFecha(selectedDate)) boton.setAttribute("aria-pressed", "true");
            else boton.setAttribute("aria-pressed", "false");
            boton.addEventListener("click", () => {
                selectedDate = fecha;
                currentDate = new Date(fecha.getFullYear(), fecha.getMonth(), 1);
                sincronizarFechaFormulario(fecha);
                renderCalendar();
                if (vistaCliente) mostrarHorariosOcupados(fecha);
                else mostrarCitas(fecha);
            });
            daysEl.appendChild(boton);
        }
    }

    function cargarCitas() {
        const valores = new FormData();
        valores.append("opc", vistaCliente ? "disponibilidad" : "listar");
        return fetch("../Controlador/ControladorCita.php", { method: "POST", body: valores })
            .then(respuesta => {
                if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);
                return respuesta.json();
            })
            .then(datos => {
                if (Array.isArray(datos)) {
                    citas = datos;
                } else if (datos && Array.isArray(datos.citas)) {
                    citas = datos.citas;
                } else if (datos && datos.success === false) {
                    throw new Error(datos.message || "El servidor no pudo consultar las citas.");
                } else {
                    throw new Error("El servidor devolvió un formato inesperado: " + JSON.stringify(datos));
                }
                actualizarHorariosDisponibles();
                renderCalendar();
                if (selectedDate) {
                    if (vistaCliente) mostrarHorariosOcupados(selectedDate);
                    else mostrarCitas(selectedDate);
                }
                return true;
            })
            .catch(error => {
                console.error("Error al cargar citas:", error);
                limpiarEventos("Error al cargar las citas: " + error.message);
                renderCalendar();
                return false;
            });
    }

    function cancelarCita(idCita, boton) {
            Swal.fire({
                icon: "warning",
                text: `¿Deseas cancelar la cita ${idCita}? Esta acción no se puede deshacer.`,
                showCancelButton: true,
                confirmButtonText: "Sí, cancelar",
                cancelButtonText: "Conservar cita"
            }).then(resultado => {
                if (!resultado.isConfirmed) return;

                boton.disabled = true;
                boton.textContent = "Cancelando...";
                const valores = new FormData();
                valores.append("opc", "delete");
                valores.append("id_cita", idCita);

                fetch("../Controlador/ControladorCita.php", { method: "POST", body: valores })
                    .then(async respuesta => {
                        const texto = await respuesta.text();
                        let datos;
                        try { datos = JSON.parse(texto); }
                        catch { throw new Error("El servidor devolvió una respuesta inesperada."); }
                        if (!respuesta.ok || !datos.success) throw new Error(datos.message || "No se pudo cancelar la cita.");
                        return datos;
                    })
                    .then(datos => {
                        citas = citas.filter(cita => String(cita.id_cita) !== String(idCita));
                        actualizarHorariosDisponibles();
                        renderCalendar();
                        if (selectedDate) mostrarCitas(selectedDate);
                        Swal.fire({ icon: "success", text: datos.message || "Cita cancelada correctamente." });
                    })
                    .catch(error => {
                        boton.disabled = false;
                        boton.textContent = "Cancelar cita";
                        Swal.fire({ icon: "error", text: error.message || "Ocurrió un error al cancelar la cita." });
                        console.error("Error al cancelar cita:", error);
                    });
            });
    }

    if (prevMonthBtn) prevMonthBtn.addEventListener("click", () => {
        currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
        selectedDate = null;
        eventDateEl.textContent = "Selecciona una fecha";
        sincronizarFechaFormulario(null);
        dibujarGraficaCitas(null);
        limpiarEventos(vistaCliente ? "Selecciona un día para consultar los horarios ocupados." : "Selecciona un día para ver las citas agendadas.");
        renderCalendar();
    });
    if (nextMonthBtn) nextMonthBtn.addEventListener("click", () => {
        currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
        selectedDate = null;
        eventDateEl.textContent = "Selecciona una fecha";
        sincronizarFechaFormulario(null);
        dibujarGraficaCitas(null);
        limpiarEventos(vistaCliente ? "Selecciona un día para consultar los horarios ocupados." : "Selecciona un día para ver las citas agendadas.");
        renderCalendar();
    });
    if (todayBtn) todayBtn.addEventListener("click", () => {
        const hoy = new Date();
        currentDate = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        selectedDate = hoy;
        sincronizarFechaFormulario(hoy);
        renderCalendar();
        if (vistaCliente) mostrarHorariosOcupados(hoy);
        else mostrarCitas(hoy);
    });

    actualizarFechaMinima();
    if (modalAgregarCita && abrirModalCitaBtn) abrirModalCitaBtn.addEventListener("click", () => {
        actualizarFechaMinima();
        if (!selectedDate) {
            Swal.fire({ icon: "info", text: "Primero selecciona la fecha en el calendario." });
            return;
        }
        if (claveFecha(selectedDate) < claveFecha(new Date())) {
            Swal.fire({ icon: "error", text: "Selecciona una fecha actual o futura en el calendario." });
            return;
        }
        frmAgregarCita?.reset();
        if (buscarMascotaInput) buscarMascotaInput.value = "";
        pintarMascotas("");
        sincronizarFechaFormulario(selectedDate);
        modalAgregarCita.showModal();
        cargarCitas();
    });
    [cerrarModalCitaBtn, cancelarModalCitaBtn].forEach(boton => {
        if (boton && modalAgregarCita) boton.addEventListener("click", () => modalAgregarCita.close());
    });
    if (modalAgregarCita) modalAgregarCita.addEventListener("click", evento => {
        if (evento.target === modalAgregarCita) modalAgregarCita.close();
    });

    if (frmAgregarCita) frmAgregarCita.addEventListener("submit", evento => {
        evento.preventDefault();
        const valores = new FormData(frmAgregarCita);
        const fechaValor = String(valores.get("fecha") || "");
        const hoy = claveFecha(new Date());
        if (!fechaValor || fechaValor < hoy) {
            Swal.fire({ icon: "error", text: "No puedes agendar una cita en una fecha pasada." });
            return;
        }
        const horaValor = String(valores.get("hora") || "");
        const minutosSeleccionados = horaValor.split(":").map(Number);
        if (fechaValor === hoy && minutosSeleccionados[0] * 60 + minutosSeleccionados[1] <= new Date().getHours() * 60 + new Date().getMinutes()) {
            actualizarHorariosDisponibles();
            Swal.fire({ icon: "error", text: "Ese horario ya pasó. Selecciona una hora disponible." });
            return;
        }
        const fechaAgendada = fechaDeCita(valores.get("fecha"));
        valores.append("opc", "create");
        fetch("../Controlador/ControladorCita.php", { method: "POST", body: valores })
            .then(async respuesta => {
                const texto = await respuesta.text();
                let datos;
                try { datos = JSON.parse(texto); }
                catch { throw new Error("El servidor devolvió una respuesta inesperada."); }
                if (!respuesta.ok) throw new Error(datos.message || "No se pudo registrar la cita.");
                return datos;
            })
            .then(datos => {
                if (!datos.success) throw new Error(datos.message || "No se pudo registrar la cita.");
                if (!modalAgregarCita) {
                    Swal.fire({ icon: "success", text: datos.message || "Cita agendada correctamente." })
                        .then(() => {
                            window.location.href = "ConsultarCitaV.php";
                        });
                    return;
                }
                modalAgregarCita.close();
                frmAgregarCita.reset();
                if (buscarMascotaInput) buscarMascotaInput.value = "";
                pintarMascotas("");
                if (fechaAgendada) {
                    selectedDate = fechaAgendada;
                    currentDate = new Date(fechaAgendada.getFullYear(), fechaAgendada.getMonth(), 1);
                    sincronizarFechaFormulario(fechaAgendada);
                }
                cargarCitas();
                Swal.fire({ icon: "success", text: datos.message || "Cita agendada correctamente." });
            })
            .catch(async error => {
                await cargarCitas();
                actualizarHorariosDisponibles();
                Swal.fire({ icon: "error", text: error.message || "Ocurrió un error al procesar la solicitud." });
                console.error("Error al agendar cita:", error);
            });
    });

    renderCalendar();
    cargarCitas();
});
