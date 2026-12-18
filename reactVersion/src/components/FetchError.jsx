// The error state shared by every fetch: a readable message and a way to try again.
function FetchError({ what, message, onRetry }) {
  return (
    <div className="fetchError" role="alert">
      <p>
        <strong>Couldn't load {what}.</strong> {message}
      </p>
      <button type="button" onClick={onRetry}>Try again</button>
    </div>
  );
}

export default FetchError;
