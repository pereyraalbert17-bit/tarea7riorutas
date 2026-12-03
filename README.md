# RíoRutas · T07 — Estimación del tiempo de viaje fluvial

Aplicación que estima cuántas horas dura un viaje fluvial de RíoRutas. El usuario elige origen, destino,
distancia, tipo de embarcación, sentido (surcada o bajada) y temporada (creciente o vaciante), y la web responde
con la duración estimada y el margen de error del modelo (error absoluto medio en prueba).

- **Curso:** Seminario de Complementación Práctica II (PIAD530) · NRC 53384 · SNT26-1
- **Docente:** Ing. Mtro. Christian Arévalo Jesús
- **Autor:** Albert Josue Pereyra Inga — **trabajo individual**

> ## ⚠️ Datos simulados
> Los viajes usados para entrenar el modelo **no son registros reales**. No hay viajes registrados en una base de
> datos del autor, así que `ml/viajes.csv` se generó con el script `ml/generar_viajes_simulados.py` (420 viajes en
> 14 rutas, con velocidades por embarcación, sentido y temporada, más variación aleatoria). El modelo aprende esas
> reglas simuladas, por lo que sus estimaciones **no deben usarse para planificar viajes reales**. Con viajes reales
> exportados de MySQL (`ml/exportar.sql`) el mismo cuaderno entrena un modelo válido.

## Arquitectura

| Capa | Tecnología | Qué hace |
|---|---|---|
| Datos | `ml/viajes.csv` (simulado) | 7 columnas: origen, destino, tipo_embarcacion, sentido, temporada, distancia_km, duracion_horas |
| Entrenamiento | Google Colab, pandas, scikit-learn, TensorFlow/Keras | Entrena una red neuronal de regresión y la compara con un modelo base (el promedio) |
| API | Python 3.12, Django 5.2, Django REST Framework, django-cors-headers | Carga el modelo una vez y responde `POST /api/predecir/` |
| Frontend | React 19 + Vite | Página «Estimar tiempo» con diseño en vino y crema |

El entrenamiento se hace una sola vez en Colab. Django carga los artefactos al arrancar y responde cada consulta
sin volver a entrenar.

## Resultados del modelo

Entrenado en Google Colab con `ml/viajes.csv` (datos simulados). Métricas sobre los viajes de prueba, que el
modelo no vio al entrenar (partición 80 % / 20 %, semilla 42):

| Métrica | Valor |
|---|---|
| MAE del modelo (red neuronal) | 1,87 h |
| MAE del modelo base (siempre el promedio) | 18,65 h |
| Filas del dataset (válidas tras la limpieza) | 420 |
| Viajes de prueba | 84 |

La red reduce el error unas 10 veces respecto al modelo base. El modelo solo se exporta si su MAE es menor que el
del base, y la API muestra ese MAE como margen de error de cada estimación. Estas cifras describen el desempeño sobre
datos simulados (ver aviso arriba), no sobre viajes reales.

**Limitaciones conocidas.** La API valida que el par origen–destino exista en los datos de entrenamiento, pero no
valida que la embarcación opere esa ruta ni que la distancia corresponda a la ruta: con combinaciones que nunca
se vieron juntas puede devolver una estimación poco confiable.

## Estructura del repositorio

```
riorutas/
├── ml/
│   ├── S05_T07_Entrenamiento_PereyraInga.ipynb
│   ├── generar_viajes_simulados.py     # genera viajes.csv (datos simulados)
│   ├── viajes.csv
│   ├── exportar.sql                    # consulta para exportar viajes reales de MySQL
│   └── solicitud_datos_apn.md
├── riorutas-ml/                        # API Django
│   ├── config/
│   ├── prediccion/
│   │   ├── modelos/                    # modelo_tiempo.keras, preprocesador.joblib, metadata.json
│   │   ├── ml.py
│   │   ├── referencias.py
│   │   ├── serializers.py
│   │   └── views.py
│   ├── manage.py
│   └── requirements.txt
├── frontend/
│   ├── src/pages/EstimarTiempo.jsx
│   ├── src/main.jsx
│   └── src/styles.css
└── README.md
```

## Cómo reproducirlo

Requisitos: Python 3.12, Node.js y una cuenta de Google para usar Colab. Los comandos son para PowerShell en
Windows y se ejecutan desde la carpeta raíz del repositorio (`riorutas`).

### 1. Dataset
`ml/viajes.csv` ya está incluido. Para regenerarlo:

```powershell
cd ml
python generar_viajes_simulados.py
cd ..
```

Si se dispone de viajes reales, ejecutar `ml/exportar.sql` en MySQL Workbench y exportar el resultado como
`viajes.csv` (mínimo 300 viajes válidos).

### 2. Entrenar en Colab
Abrir `ml/S05_T07_Entrenamiento_PereyraInga.ipynb` en Google Colab, subir `ml/viajes.csv` al panel de archivos y
ejecutar todas las celdas. Al final se descarga `riorutas-artefactos.zip` con `modelo_tiempo.keras`,
`preprocesador.joblib`, `metadata.json` y un `requirements.txt` con las mismas versiones que usó Colab.

### 3. Levantar la API Django

```powershell
cd riorutas-ml
py -3.12 -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python manage.py runserver 8000
```

Antes de instalar, copiar `modelo_tiempo.keras`, `preprocesador.joblib` y `metadata.json` a
`riorutas-ml/prediccion/modelos/` y reemplazar `riorutas-ml/requirements.txt` por el que generó Colab.

Probar con Postman o Thunder Client:

```
POST http://localhost:8000/api/predecir/
{ "origen": "Iquitos", "destino": "Requena", "tipo_embarcacion": "lancha",
  "sentido": "surcada", "temporada": "vaciante", "distancia_km": 160 }
```

- Con el modelo instalado responde `horas_estimadas`, `mae_horas` y `version_modelo`.
- Con datos inválidos responde **400** e indica el campo que falló.
- Con una ruta que no estaba en los datos de entrenamiento responde **400** («La ruta no figura en los datos de entrenamiento»).
- `GET http://localhost:8000/api/modelo/` devuelve la metadata del modelo (503 si todavía no está instalado).

**Modo sin modelo.** Si faltan los archivos del modelo, la API no usa aprendizaje automático: devuelve el tiempo
publicado de algunas rutas (con su fuente) o una estimación referencial con una velocidad supuesta, y lo indica en
el campo `metodo`. Esas respuestas no traen margen de error.

### 4. Levantar el frontend

```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

Abrir `http://localhost:5173`. El `.env` contiene `VITE_ML_URL=http://localhost:8000`.

## Diseño del frontend

Paleta en vino y crema con detalles dorados, títulos en tipografía serif y formulario dividido en los bloques
«Trayecto» y «Condiciones». Los colores están definidos como variables en `frontend/src/styles.css`.

## Declaración de uso de IA

_Borrador a revisar: cada punto debe reflejar lo que realmente se hizo._

- **Herramienta(s):** Claude (Anthropic).
- **Para qué la usamos (pasos concretos):** adaptar el diseño del frontend del proyecto base a una paleta vino y crema; escribir el script que genera el dataset simulado `ml/generar_viajes_simulados.py` (reglas de velocidad por embarcación, sentido y temporada); probar el cuaderno y la API con esos datos; explicar la instalación de Python 3.12 y de las herramientas; y redactar este README.
- **Qué parte del código o del texto vino de la IA:** `frontend/src/styles.css`, el marcado de `frontend/src/pages/EstimarTiempo.jsx` y de `frontend/src/main.jsx`, `ml/generar_viajes_simulados.py`, el aviso de datos simulados del cuaderno y el texto de este README. El proyecto base (API Django, cuaderno de Colab y lógica del formulario) lo entregó el docente.
- **Cómo verificamos que funcionaba:** ejecutamos el cuaderno completo en Colab con el CSV simulado y comprobamos que el MAE del modelo fuera menor que el del modelo base; levantamos la API con los archivos del modelo y probamos en Postman un viaje válido, datos inválidos y una ruta desconocida; y probamos la página en el navegador con un viaje de surcada y otro de bajada.
- **Qué cambiamos de lo que propuso:** _(completar con los ajustes propios: colores, textos, cantidad o reglas de los datos simulados, etc.)_
