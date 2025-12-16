import ArcGISMap from "@arcgis/core/Map"
import FeatureLayer from "@arcgis/core/layers/FeatureLayer"
import MapView from "@arcgis/core/views/MapView"
import { watch } from "@arcgis/core/core/reactiveUtils"
import SimpleRenderer from "@arcgis/core/renderers/SimpleRenderer"
import SimpleMarkerSymbol from "@arcgis/core/symbols/SimpleMarkerSymbol"
import SimpleLineSymbol from "@arcgis/core/symbols/SimpleLineSymbol"
import Editor from "@arcgis/core/widgets/Editor"
import * as webMercatorUtils from "@arcgis/core/geometry/support/webMercatorUtils"
import * as geodeticLengthOperator from "@arcgis/core/geometry/operators/geodeticLengthOperator"

interface MapApp {
  view?: MapView
  map?: ArcGISMap
  layers?: {
    polesLayer: FeatureLayer
    transformersLayer: FeatureLayer
    linesLayer: FeatureLayer
  }
  savedExtent?: any
  editor?: Editor
  callbacks?: {
    onTransformerCreate?: (coords: { lon: number; lat: number }) => void
    onPoleCreate?: (coords: { lon: number; lat: number }) => void
    onLineCreate?: (paths: number[][][], length: number) => void
    onTransformerClick?: (info: any) => void
    onPoleClick?: (info: any) => void
    onLineClick?: (info: any) => void
  }
}

const app: MapApp = {}

let handler: IHandle

export async function initialize(
  container: HTMLDivElement,
  callbacks: {
    onTransformerCreate?: (coords: { lon: number; lat: number }) => void
    onPoleCreate?: (coords: { lon: number; lat: number }) => void
    onLineCreate?: (paths: number[][][], length: number) => void
    onTransformerClick?: (info: any) => void
    onPoleClick?: (info: any) => void
    onLineClick?: (info: any) => void
  },
  center?: [number, number]
) {
  // 0. Destroy previous view if initialize is called
  if (app.view) {
    app.view.destroy()
  }

  // 1. Define layer(s)

  const lineSymbol = new SimpleLineSymbol({
    color: "#329c22", // green
    width: "1.33px", // line width in pixels
    style: "solid", // solid, dash, dot, dash-dot etc.
  })

  const transformerSymbol = new SimpleMarkerSymbol({
    style: "square", // box
    color: "#8e44ad", // purple
    size: 12, // px
  })

  /** POLE: Small Orange Circle */
  const poleSymbol = new SimpleMarkerSymbol({
    style: "circle",
    color: "#e67e22", // orange
    size: 8, // px
  })

  const polesLayer = new FeatureLayer({
    url: "https://services6.arcgis.com/uEViOZnjj4wj8FP7/arcgis/rest/services/poles/FeatureServer/0",
    renderer: new SimpleRenderer({
      symbol: poleSymbol,
    }),
  })

  const transformersLayer = new FeatureLayer({
    url: "https://services6.arcgis.com/uEViOZnjj4wj8FP7/arcgis/rest/services/transformers/FeatureServer/0",
    renderer: new SimpleRenderer({
      symbol: transformerSymbol,
    }),
  })

  const linesLayer = new FeatureLayer({
    url: "https://services6.arcgis.com/uEViOZnjj4wj8FP7/arcgis/rest/services/lines/FeatureServer/0",
    renderer: new SimpleRenderer({
      symbol: lineSymbol,
    }),
  })

  // 2. Create a map
  const map = new ArcGISMap({
    basemap: "streets-vector",
    layers: [linesLayer, polesLayer, transformersLayer],
  })

  // 3. Create a view. View = Map + Container (div)
  const view = new MapView({
    map,
    container,
    zoom: center ? 17 : 10,
    center: center ? center : [36.817223, -1.286389],
  })

  view.popupEnabled = false

  // 5. Watch for changes in state
  handler = watch(
    () => view.stationary && view.extent,
    () => {
      app.savedExtent = view.extent.toJSON()
    }
  )

  // 6. Handle feature clicks to show popup

  view.on("click", async (event) => {
    const response = await view.hitTest(event)

    if (!response.results.length) return

    const result = response.results.find(
      (r) =>
        r.layer === polesLayer ||
        r.layer === transformersLayer ||
        r.layer === linesLayer
    )

    if (!result) return

    const layer = result.layer

    if (layer === polesLayer) {
      callbacks.onPoleClick?.({
        attributes: result?.graphic?.attributes,
      })
    }

    if (layer === transformersLayer) {
      callbacks.onTransformerClick?.({
        attributes: result.graphic.attributes,
      })
    }

    if (layer === linesLayer) {
      callbacks.onLineClick?.({
        attributes: result.graphic.attributes,
      })
    }
  })

  app.map = map
  app.layers = { polesLayer, transformersLayer, linesLayer }
  app.view = view

  app.callbacks = callbacks

  return {
    cleanup,
    app,
    switchBasemap,

    refreshView,
  }
}

function cleanup() {
  handler?.remove()
  app.view?.destroy()
}

function switchBasemap(name: string) {
  if (!app.map) return
  app.map.basemap = name
}

function refreshView() {
  if (!app.view || !app.layers) return

  console.log("Refreshing map...")

  // 1. Refresh all layers (forces a query refresh)
  app.layers.polesLayer.refresh()
  app.layers.transformersLayer.refresh()
  app.layers.linesLayer.refresh()
}
