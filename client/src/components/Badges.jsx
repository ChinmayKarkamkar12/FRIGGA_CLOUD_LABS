export const Severity = ({ value }) => (
  <span className={`severity severity-${value}`}>{value}</span>
);

export const Status = ({ value }) => <span className={`status status-${value}`}>{value}</span>;
