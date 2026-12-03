"""
Genera ml/viajes.csv con viajes SIMULADOS (datos sintéticos, no reales).

Se usa solo porque el equipo no dispone de viajes registrados en una base de datos real.
El resultado debe declararse como simulado en el README y en la declaración de uso de IA.

Uso:  python generar_viajes_simulados.py
Salida: viajes.csv con las columnas origen, destino, tipo_embarcacion, sentido,
        temporada, distancia_km, duracion_horas
"""
import csv
import math
import random
from pathlib import Path

random.seed(42)

# (puerto, distancia aproximada en km desde Iquitos, sentido de Iquitos hacia el puerto, embarcaciones, pesos)
RUTAS = [
    ("Nauta",      100, "surcada", {"lancha": 3, "rapido": 2}),
    ("Requena",    160, "surcada", {"lancha": 3, "rapido": 2}),
    ("Contamana",  580, "surcada", {"lancha": 3, "rapido": 2}),
    ("Yurimaguas", 720, "surcada", {"lancha": 2, "rapido": 3, "ferry": 2}),
    ("Indiana",     40, "bajada",  {"lancha": 3}),
    ("Pevas",      300, "bajada",  {"lancha": 3, "rapido": 2}),
    ("Santa Rosa", 420, "bajada",  {"lancha": 2, "rapido": 2, "ferry": 3}),
]

# velocidad media (km/h) en aguas normales, según sentido de la navegación
VELOCIDAD = {
    "lancha": {"surcada": 9,  "bajada": 13},
    "rapido": {"surcada": 33, "bajada": 40},
    "ferry":  {"surcada": 15, "bajada": 20},
}
# efecto de la temporada sobre la velocidad
TEMPORADA = {
    "creciente": {"surcada": 0.93, "bajada": 1.06},
    "vaciante":  {"surcada": 0.98, "bajada": 0.96},   # bancos de arena y menor calado
}
# horas fijas de embarque y escalas: base + por cada 100 km
ESCALAS = {"lancha": (1.5, 1.0), "rapido": (0.7, 0.3), "ferry": (1.2, 0.5)}

TOTAL = 420
filas = []

combos = []
for puerto, km, sentido_ida, naves in RUTAS:
    sentido_vuelta = "bajada" if sentido_ida == "surcada" else "surcada"
    for nave, peso in naves.items():
        combos.append(("Iquitos", puerto, km, sentido_ida, nave, peso))
        combos.append((puerto, "Iquitos", km, sentido_vuelta, nave, peso))

pesos = [c[5] for c in combos]
for origen, destino, km, sentido, nave, _ in random.choices(combos, weights=pesos, k=TOTAL):
    temporada = random.choice(["creciente", "vaciante"])
    velocidad = VELOCIDAD[nave][sentido] * TEMPORADA[temporada][sentido]
    base, por_100 = ESCALAS[nave]
    horas = km / velocidad + base + por_100 * km / 100
    horas *= math.exp(random.gauss(0, 0.07))          # variación normal del viaje
    if random.random() < 0.06:                         # demoras ocasionales (averías, esperas)
        horas += random.uniform(1, 8)
    minutos = round(horas * 60)                        # como TIMESTAMPDIFF(MINUTE, ...)
    filas.append([origen, destino, nave, sentido, temporada, km, round(minutos / 60, 2)])

salida = Path(__file__).with_name("viajes.csv")
with salida.open("w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["origen", "destino", "tipo_embarcacion", "sentido", "temporada",
                "distancia_km", "duracion_horas"])
    w.writerows(filas)
print(f"{len(filas)} viajes simulados escritos en {salida}")
