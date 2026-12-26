// Мир без края: кто ушёл за правый край, выходит слева. SIZE = длина круга по каждой стороне, EDGE = откуда начинается счёт.
export const SIZE = 200, EDGE = -75;
export const wrap = v => v - SIZE * Math.floor((v - EDGE) / SIZE);        // настоящее место на карте
export const gap = v => v - SIZE * Math.round(v / SIZE);                  // кратчайшая разница двух мест
export const near = (v, o) => v - SIZE * Math.round((v - o) / SIZE);      // ближайшая к o копия места
export const dist = (a, b) => Math.hypot(gap(a.x - b.x), gap(a.z - b.z)); // расстояние напрямик, хоть через край
