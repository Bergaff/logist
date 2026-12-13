import { Fragment } from "react";

// Axonometric projection in the local coordinate system of the mill.
type V = [number, number, number];
const xy = ([x, y, z]: V) => [25 + x + y, 155 - 0.43 * x + 0.43 * y - z];
const points = (v: V[]) => v.map((p) => xy(p).join(",")).join(" ");
const face = (v: V[], fill: string) => (
  <polygon points={points(v)} fill={fill} />
);
const line = (...v: V[]) => <polyline points={points(v)} fill="none" />;
const repeat = (n: number, fn: (i: number) => React.ReactNode) =>
  Array.from({ length: n }, (_, i) => <Fragment key={i}>{fn(i)}</Fragment>);
function box(x: number, y: number, w: number, d: number, h: number, b = 0) {
  const z = b + h;
  return (
    <g>
      {face(
        [
          [x, y, b],
          [x, y + d, b],
          [x, y + d, z],
          [x, y, z],
        ],
        "#116353",
      )}
      {face(
        [
          [x, y + d, b],
          [x + w, y + d, b],
          [x + w, y + d, z],
          [x, y + d, z],
        ],
        "#07493f",
      )}
      {face(
        [
          [x, y, z],
          [x + w, y, z],
          [x + w, y + d, z],
          [x, y + d, z],
        ],
        "#267764",
      )}
    </g>
  );
}
function chimney(x: number, y: number, h: number) {
  const [a, b] = xy([x, y, 0]);
  return (
    <g transform={`translate(${a} ${b})`}>
      <path d={`M-8 0L-5 -${h} H5 L8 0 Q0 6 -8 0`} fill="url(#stack)" />
      {repeat(4, (i) => (
        <ellipse
          cy={-h + i * 5}
          rx={5 + i * 0.14}
          ry="2.1"
          fill={i ? "none" : "#033f36"}
        />
      ))}
      {repeat(3, (i) => (
        <path d={`M-6.5 ${-h + 23 + i * 16} q6 5 13 0`} />
      ))}
      <path strokeOpacity=".5" d={`M-2 -${h - 3}L-4 0M3 -${h - 3}L4 0`} />
    </g>
  );
}
function hall(x: number, y: number, w: number, d: number, h: number) {
  const r = d * 0.34;
  return (
    <g>
      {box(x, y, w, d, h)}
      {face(
        [
          [x, y, h],
          [x, y + d / 2, h + r],
          [x, y + d, h],
        ],
        "#196555",
      )}
      {face(
        [
          [x, y, h],
          [x + w, y, h],
          [x + w, y + d / 2, h + r],
          [x, y + d / 2, h + r],
        ],
        "#318571",
      )}
      {face(
        [
          [x, y + d / 2, h + r],
          [x + w, y + d / 2, h + r],
          [x + w, y + d, h],
          [x, y + d, h],
        ],
        "#115949",
      )}
      <g strokeWidth=".5" opacity=".65">
        {repeat(27, (i) =>
          line(
            [x + (w * i) / 27, y + d / 2, h + r],
            [x + (w * i) / 27, y + d, h],
          ),
        )}
      </g>
      {line([x, y, h - 3], [x, y + d, h - 3], [x + w, y + d, h - 3])}
      {repeat(10, (i) => {
        const a = x + 4 + (i * (w - 4)) / 10;
        return (
          <g>
            {face(
              [
                [a, y + d, h - 8],
                [a + 8, y + d, h - 8],
                [a + 8, y + d, h - 18],
                [a, y + d, h - 18],
              ],
              "#328673",
            )}
            {line([a + 4, y + d, h - 8], [a + 4, y + d, h - 18])}
            {line([a, y + d, h - 13], [a + 8, y + d, h - 13])}
            {line([a - 2, y + d, 0], [a - 2, y + d, h - 3])}
          </g>
        );
      })}
      {face(
        [
          [x, y + 8, 0],
          [x, y + d - 8, 0],
          [x, y + d - 8, 21],
          [x, y + 8, 21],
        ],
        "#08493f",
      )}
      {repeat(7, (i) => line([x, y + 8, i * 2.7], [x, y + d - 8, i * 2.7]))}
      {repeat(4, (i) => {
        const a = y + 5 + (i * (d - 8)) / 4;
        return face(
          [
            [x, a, h - 6],
            [x, a + 5, h - 6],
            [x, a + 5, h - 12],
            [x, a, h - 12],
          ],
          "#4d9d80",
        );
      })}
    </g>
  );
}
export function Factory() {
  return (
    <svg
      className="mill"
      preserveAspectRatio="none"
      viewBox="0 -17 380 257"
      fill="none"
      stroke="#7ee0af"
      strokeWidth=".86"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="stack">
          <stop stopColor="#278b74" />
          <stop offset="1" stopColor="#00352f" />
        </linearGradient>
      </defs>
      <g opacity=".23" strokeWidth=".75">
        {repeat(33, (i) => (
          <>
            {line([i * 21 - 240, -400, 0], [i * 21 - 240, 520, 0])}
            {line([-400, i * 21 - 240, 0], [520, i * 21 - 240, 0])}
          </>
        ))}
      </g>
      <g opacity=".92">
        {box(1, -8, 218, 156, 3, -4)}
        {line([3, -4, 0], [215, -4, 0], [215, 144, 0], [3, 144, 0], [3, -4, 0])}
        {chimney(146, 3, 80)}
        {chimney(172, 9, 83)}
        {box(128, 18, 71, 42, 37)}
        {box(142, 25, 22, 25, 15, 37)}
        {repeat(7, (i) => line([129, 19 + i * 5, 12], [129, 19 + i * 5, 32]))}
        {repeat(2, (i) => {
          let [a, b] = xy([189, 83 + i * 22, 0]);
          return (
            <g transform={`translate(${a} ${b})`}>
              <path d="M-13 0v-52l13-8 13 8V0Q0 10 -13 0Z" fill="url(#stack)" />
              {repeat(6, (j) => (
                <path d={`M-13 ${-52 + j * 9}q13 10 26 0`} />
              ))}
              <path d="M-5 -50V3M-8 -51V2" />
            </g>
          );
        })}
        {repeat(3, (i) => hall(35, 1 + i * 36, 126, 36, 39))}
        {box(77, 111, 62, 18, 15)}
        {repeat(6, (i) => {
          let a = 81 + i * 10;
          return face(
            [
              [a, 129, 4],
              [a, 129, 11],
              [a + 5, 129, 11],
              [a + 5, 129, 4],
            ],
            "#469c7e",
          );
        })}
        {box(171, 118, 25, 14, 9)}
        {repeat(3, (j) =>
          repeat(3, (i) => box(6, j * 33 + 6, 19, 21, 3.2, i * 3.2)),
        )}
        {repeat(2, (j) =>
          repeat(4, (i) => box(15 + j * 28, 115, 22, 14, 3.2, i * 3.2)),
        )}
      </g>
    </svg>
  );
}
