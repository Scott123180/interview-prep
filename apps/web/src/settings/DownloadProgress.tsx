/** A download's progress: a named bar (MB received of the total) and, optionally, the words (025). */
export function DownloadProgress({ label, receivedMb, totalMb, text }: { label: string; receivedMb: number; totalMb: number; text?: string }) {
  const max = Math.max(totalMb, 1);
  return (
    <div className="download-progress">
      <progress aria-label={label} value={Math.min(receivedMb, max)} max={max} aria-valuetext={`${receivedMb} of ${totalMb} MB`} />
      {text && <span className="hint">{text}</span>}
    </div>
  );
}
