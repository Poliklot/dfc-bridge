export { getStaticPaths } from '../../example-files.js';

export function GET({ props }) {
  return new Response(props.body, { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
}
