import React from "react";

function Loader({ message = "Loading, please wait..." }) {
  return (
    <div className="novamart-loader" role="status" aria-live="polite">
      <div className="loader-spinner" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

export default Loader;