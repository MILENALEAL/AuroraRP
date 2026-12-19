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
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {schoolYears.map((y) => (
          <label
            key={y}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-sm leading-none cursor-pointer transition-colors has-checked:border-gold/60 has-checked:bg-gold/10 has-disabled:cursor-not-allowed has-disabled:opacity-40"
          >
            <input
              className="m-0 h-4 w-4 shrink-0 accent-gold"
              type="checkbox"
              name="years"
              value={y}
              disabled={!allowed.includes(y)}
              defaultChecked={allowed.includes(y) && !!value?.includes(y)}
            />
            <span className="whitespace-nowrap">{y}º ano</span>
          </label>
        ))}
      </div>
      <small className="text-muted-foreground">
        Marque um ou mais anos. Para todos, marque os quatro.
      </small>
    </fieldset>
  );
}
