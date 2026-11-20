import type { GraphicDocument, GraphicLayer } from './templates';

export type Point = [number, number];
export type ErasedStroke = { size: number; points: Point[] };
export type ImageCrop = { zoom: number; x: number; y: number };
export const elementKinds = ['triangle','star','diamond','hexagon','line','arrow','chart','sheet','form','frame','mockup','desktop'] as const;
export type ElementKind = typeof elementKinds[number];
export type EditorLayer = Omit<GraphicLayer, 'kind'> & {
  kind: GraphicLayer['kind'] | 'path' | ElementKind;
  locked?: boolean;
  crop?: ImageCrop;
  rotation?: number;
  flipX?: boolean;
  flipY?: boolean;
  radius?: number;
  elementContent?: string;
  points?: Point[];
  strokeSize?: number;
  erasures?: ErasedStroke[];
};
export type EditorDocument = Omit<GraphicDocument, 'layers'> & { layers: EditorLayer[] };
export type ResizeEdge = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';
export type Tool = 'select' | 'pencil' | 'eraser' | 'eyedropper';
export type LayerStyle = Pick<EditorLayer, 'color' | 'fontSize' | 'font' | 'weight' | 'opacity' | 'strokeSize' | 'radius'>;
export const resizeEdges: ResizeEdge[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
export const imageCropDefault: ImageCrop = { zoom: 100, x: 50, y: 50 };

export function bound(number: number, min: number, max: number) {
  return Math.max(min, Math.min(number, max));
}
export function numberIn(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? bound(value, min, max) : fallback;
}
export function restoreGraphicLayerFeatures(layer: EditorLayer) {
  const limits = (points: unknown, min: number, max: number): Point[] => Array.isArray(points)
    ? points.slice(0, 220).flatMap(point => Array.isArray(point) && point.length === 2 &&
      point.every(value => typeof value === 'number' && Number.isFinite(value))
      ? [[numberIn(point[0], min, max, 0), numberIn(point[1], min, max, 0)] as Point] : [])
    : [];
  const crop = layer.crop ? {
    zoom: numberIn(layer.crop.zoom, 100, 400, 100),
    x: numberIn(layer.crop.x, 0, 100, 50),
    y: numberIn(layer.crop.y, 0, 100, 50),
  } : undefined;
  return {
    locked: layer.locked === true || undefined,
    crop,
    rotation: numberIn(layer.rotation,-180,180,0),
    flipX: layer.flipX===true||undefined,
    flipY: layer.flipY===true||undefined,
    radius: numberIn(layer.radius,0,50,0),
    elementContent: typeof layer.elementContent==='string'?layer.elementContent.slice(0,1000):undefined,
    points: layer.kind === 'path' ? limits(layer.points, 0, 100) : undefined,
    strokeSize: layer.kind === 'path' ? numberIn(layer.strokeSize, .2, 12, .6) : undefined,
    erasures: Array.isArray(layer.erasures) ? layer.erasures.slice(0, 24).flatMap(stroke => {
      const points = limits(stroke?.points, -100, 200);
      return points.length ? [{ points, size: numberIn(stroke?.size, .2, 12, 2.5) }] : [];
    }) : undefined,
  };
}

export function resizedLayer(layer: EditorLayer, edge: ResizeEdge, dx: number, dy: number) {
  const right = layer.x + layer.width;
  const bottom = layer.y + layer.height;
  const x = edge.includes('w') ? bound(layer.x + dx, 0, right - 1) : layer.x;
  const y = edge.includes('n') ? bound(layer.y + dy, 0, bottom - 1) : layer.y;
  const width = edge.includes('e') ? bound(layer.width + dx, 1, Math.max(layer.width, 100 - layer.x)) : right - x;
  const height = edge.includes('s') ? bound(layer.height + dy, 1, Math.max(layer.height, 100 - layer.y)) : bottom - y;
  return { x, y, width, height };
}

export function toLayerPoint(point: Point, layer: EditorLayer): Point {
  return [(point[0] - layer.x) * 100 / layer.width, (point[1] - layer.y) * 100 / layer.height];
}
export function pointString(points: Point[], x: number, y: number, width: number, height: number) {
  return points.map(([px, py]) => (x + px * width / 100) + ',' + (y + py * height / 100)).join(' ');
}
export function finishedStroke(points: Point[], strokeSize: number) {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const x = bound(Math.min(...xs) - strokeSize, 0, 99);
  const y = bound(Math.min(...ys) - strokeSize, 0, 99);
  const width = Math.max(1, Math.min(100, Math.max(...xs) + strokeSize) - x);
  const height = Math.max(1, Math.min(100, Math.max(...ys) + strokeSize) - y);
  return { x, y, width, height, points: points.map(([px, py]) => [(px - x) * 100 / width, (py - y) * 100 / height] as Point) };
}

export function layerTransform(rotation:number,flipX:boolean,flipY:boolean,cx:number,cy:number){
 return rotation || flipX || flipY ? `translate(${cx} ${cy}) rotate(${rotation}) scale(${flipX?-1:1} ${flipY?-1:1}) translate(${-cx} ${-cy})` : undefined;
}

// Converts a drag in canvas percentage units to the rotated local axes.
export function localResizeDelta(dx:number,dy:number,rotation:number,width:number,height:number){
 const angle=-rotation*Math.PI/180;
 const x=dx*width,y=dy*height;
 return [(x*Math.cos(angle)-y*Math.sin(angle))/width,(x*Math.sin(angle)+y*Math.cos(angle))/height] as Point;
}
