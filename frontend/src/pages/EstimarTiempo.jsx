import React, { useState } from "react";

const API = (import.meta.env.VITE_ML_URL || "http://localhost:8000").replace(/\/$/, "");
const formato = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 });

function mensajeError(datos) {
  if (typeof datos.detail === "string") return datos.detail;
  return Object.entries(datos).map(([campo, mensaje]) =>
    `${campo.replaceAll("_", " ")}: ${[].concat(mensaje).join(" ")}`
  ).join(". ");
}

export default function EstimarTiempo() {
  const [resultado, guardarResultado] = useState(null);
  const [error, guardarError] = useState("");
  const [cargando, guardarCargando] = useState(false);

  async function enviar(evento) {
    evento.preventDefault();
    const datos = Object.fromEntries(new FormData(evento.currentTarget));
    datos.distancia_km = Number(datos.distancia_km);
    guardarResultado(null);
    guardarError("");
    guardarCargando(true);
    try {
      const respuesta = await fetch(`${API}/api/predecir/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const contenido = await respuesta.json().catch(() => null);
      if (!respuesta.ok || !contenido) {
        throw new Error(contenido ? mensajeError(contenido) : `Respuesta no disponible (HTTP ${respuesta.status}).`);
      }
      guardarResultado(contenido);
    } catch (fallo) {
      guardarError(fallo instanceof TypeError ? "No se pudo conectar con el servicio de estimación." : fallo.message);
    } finally {
      guardarCargando(false);
    }
  }

  return (
    <>
      <div className="intro">
        <p className="etiqueta-seccion">Planifica tu viaje fluvial</p>
        <h1 id="titulo">Estimar tiempo de viaje</h1>
        <p>Indica el trayecto y las condiciones del río para obtener la duración aproximada de tu viaje.</p>
      </div>
      <section className="panel" aria-labelledby="titulo">
        <form onSubmit={enviar}>
          <fieldset disabled={cargando}>
            <legend>Datos del viaje</legend>
            <div className="grupo" role="group" aria-labelledby="g-trayecto">
              <h2 id="g-trayecto">Trayecto</h2>
              <label>Origen<input name="origen" maxLength={60} required /></label>
              <label>Destino<input name="destino" maxLength={60} required /></label>
              <label className="ancho">Distancia (km)<input type="number" name="distancia_km" min={1} max={3000} step="any" required /></label>
            </div>
            <div className="grupo" role="group" aria-labelledby="g-condiciones">
              <h2 id="g-condiciones">Condiciones</h2>
              <label className="ancho">Embarcación<select name="tipo_embarcacion">
                <option value="lancha">Lancha</option><option value="rapido">Rápido</option><option value="ferry">Ferry</option>
              </select></label>
              <label>Sentido<select name="sentido">
                <option value="bajada">Bajada</option><option value="surcada">Surcada</option>
              </select></label>
              <label>Temporada<select name="temporada">
                <option value="creciente">Creciente</option><option value="vaciante">Vaciante</option>
              </select></label>
            </div>
            <button>{cargando ? "Estimando…" : "Estimar viaje"}</button>
          </fieldset>
        </form>
        {error && <p className="error" role="alert">{error}</p>}
        <div role="status">{resultado && <div className="resultado">
          <span className="etiqueta">Tiempo estimado</span>
          <strong>≈ {formato.format(resultado.horas_estimadas)} h</strong>
          {resultado.metodo === "publicado" && (
            <p>Tiempo publicado para esta ruta y embarcación, sin ajuste por distancia ingresada, temporada o sentido seleccionado. <a href={resultado.fuente_url}>{resultado.fuente}</a></p>
          )}
          {resultado.metodo === "referencial" && (
            <p>Estimación referencial con una velocidad supuesta de {formato.format(resultado.velocidad_referencia_kmh)} km/h.</p>
          )}
          {resultado.version_modelo && (
            <p>Error absoluto medio en prueba de {formato.format(resultado.mae_horas)} h · Modelo v{resultado.version_modelo}</p>
          )}
        </div>}</div>
      </section>
    </>
  );
}
