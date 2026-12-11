async function req(url, opts) {
  const r = await fetch(url, opts);
  if (!r.ok) throw new Error(`${url} → ${r.status}`);
  return r.json();
}
export const getExercises = () => req('/api/exercises');
export const getStats = () => req('/api/stats');
export const postCompletion = (exerciseId, score) =>
  req('/api/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ exerciseId, score }) });
