<?php
require_once __DIR__ . "/../Modelo/TratamientoModelo.php";

class TratamientoControlador
{
    public function registrar(PDO $conexion, string $idDiagnostico, array $datos): string
    {
        $fechaInicial = trim($datos["fecha_inicial"] ?? "");
        $fechaFinal = trim($datos["fecha_final"] ?? "");
        $medicamentos = $this->listaTexto($datos["nombre_medicamento"] ?? []);
        $dosis = $this->listaTexto($datos["dosis"] ?? []);
        $frecuencias = $this->listaTexto($datos["frecuencia_administracion"] ?? []);

        if (count($medicamentos) === 0 || count($medicamentos) !== count($dosis) || count($medicamentos) !== count($frecuencias)) {
            throw new InvalidArgumentException("Completa medicamento, dosis y frecuencia para cada tratamiento.");
        }

        foreach ($medicamentos as $indice => $medicamento) {
            if ($medicamento === "" || $this->longitud($medicamento) > 100
                || $dosis[$indice] === "" || $this->longitud($dosis[$indice]) > 50
                || $frecuencias[$indice] === "" || $this->longitud($frecuencias[$indice]) > 100) {
                throw new InvalidArgumentException("Revisa medicamento, dosis y frecuencia de cada tratamiento.");
            }
        }

        if (!$this->fechaValida($fechaInicial) || !$this->fechaValida($fechaFinal) || $fechaFinal < $fechaInicial) {
            throw new InvalidArgumentException("Revisa medicamento, dosis, frecuencia y vigencia del tratamiento.");
        }

        $modelo = new TratamientoModelo();
        $primerIdTratamiento = "";
        foreach ($medicamentos as $indice => $medicamento) {
            $idTratamiento = "TRAT-" . strtoupper(bin2hex(random_bytes(12)));
            $modelo->crear($conexion, $idTratamiento, $idDiagnostico, [
                "nombre_medicamento" => $medicamento,
                "dosis" => $dosis[$indice],
                "frecuencia_administracion" => $frecuencias[$indice],
                "fecha_inicial" => $fechaInicial,
                "fecha_final" => $fechaFinal
            ]);
            if ($primerIdTratamiento === "") {
                $primerIdTratamiento = $idTratamiento;
            }
        }

        return $primerIdTratamiento;
    }

    private function listaTexto($valor): array
    {
        if (!is_array($valor)) {
            $valor = [$valor];
        }

        return array_map(
            static function ($item): string {
                return is_string($item) ? trim($item) : "";
            },
            array_values($valor)
        );
    }

    private function fechaValida(string $fecha): bool
    {
        $valor = DateTime::createFromFormat("!Y-m-d", $fecha);
        return $valor !== false && $valor->format("Y-m-d") === $fecha;
    }

    private function longitud(string $valor): int
    {
        return function_exists("mb_strlen") ? mb_strlen($valor, "UTF-8") : strlen($valor);
    }
}
