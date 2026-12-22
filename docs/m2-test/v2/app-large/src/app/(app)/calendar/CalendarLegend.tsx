export function CalendarLegend() {
  return (
    <p data-testid="calendar-legend" className="flex gap-4 text-[12px] text-muted">
      <span><span className="text-danger">●</span> overdue</span>
      <span><span className="text-muted">●</span> done (struck through)</span>
    </p>
  );
}
