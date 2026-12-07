interface Props {
  label: string;
  value?: string;
  detail?: string;
  last?: boolean;
}

/** Receipt-style row inside a card; a faint divider separates it from the next one. */
export function Row({ label, value, detail, last = false }: Props) {
  const border = last ? "" : "border-b border-mv-line";
  return (
    <div className={`flex items-center justify-between gap-3 py-3 ${border}`}>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-mv-bone">{label}</div>
        {detail ? <div className="text-xs text-mv-mist mt-0.5 break-all">{detail}</div> : null}
      </div>
      {value ? <div className="text-sm text-mv-mist text-right break-words max-w-[60%]">{value}</div> : null}
    </div>
  );
}
