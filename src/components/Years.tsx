import { schoolYears } from "@/services/years";
export function Years({
  value,
  allowed = schoolYears,
}: {
  value?: number[] | undefined;
  allowed?: number[] | undefined;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm">Anos acadêmicos</legend>
      <div className="flex flex-wrap gap-2">
        {schoolYears.map((y) => (
          <label
            key={y}
            className="flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm has-checked:bg-gold/10 has-disabled:opacity-40"
          >
            <input
              className="accent-gold"
              type="checkbox"
              name="years"
              value={y}
              disabled={!allowed.includes(y)}
              defaultChecked={allowed.includes(y) && !!value?.includes(y)}
            />
            {y}º ano
          </label>
        ))}
      </div>
      <small className="text-muted-foreground">
        Marque um ou mais anos. Para todos, marque os quatro.
      </small>
    </fieldset>
  );
}
