// The loading state shared by every fetch: a spinning ring and a short message.
// role="status" makes screen readers announce the message; the ring itself is
// decoration, so it is hidden from them.
function Loading({ message }) {
  return (
    <p className="loading" role="status">
      <span className="spinner" aria-hidden="true"></span>
      {message}
    </p>
  );
}

export default Loading;
