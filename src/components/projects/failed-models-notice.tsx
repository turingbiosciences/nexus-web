/**
 * Names the model types a run produced no result for.
 *
 * A run can finish, report Completed and still be missing models: each model
 * type trains on its own, and one failing leaves the others untouched. That
 * happened for three of four models and nothing in the UI said so, which is
 * why this notice sits above the performance table rather than in a log.
 */
export function FailedModelsNotice({
  failedModels,
}: Readonly<{
  failedModels?: Record<string, string> | null;
}>) {
  const names = Object.keys(failedModels ?? {}).sort((a, b) =>
    a.localeCompare(b)
  );
  if (names.length === 0) return null;

  return (
    <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-900">
      <p className="text-sm font-medium">
        {names.length === 1
          ? '1 model did not finish'
          : `${names.length} models did not finish`}
      </p>
      <p className="mt-0.5 text-xs">
        The results below cover only the models that finished.
      </p>
      <ul className="mt-2 space-y-1">
        {names.map((name) => (
          <li key={name} className="text-xs">
            <span className="font-mono font-medium">{name}</span>
            {failedModels?.[name] ? (
              <>
                {' — '}
                <span className="font-mono">{failedModels[name]}</span>
              </>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
