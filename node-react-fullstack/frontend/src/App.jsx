import { useEffect, useState } from "react";

function App() {
  const [message, setMessage] = useState("Loading...");
  const [stackHint, setStackHint] = useState("");

  useEffect(() => {
    fetch("http://localhost:5000/api/message")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        return response.json();
      })
      .then((data) => {
        setMessage(data.message);
        setStackHint(data.stackHint);
      })
      .catch((error) => {
        setMessage(`Failed to load backend message: ${error.message}`);
      });
  }, []);

  return (
    <main style={{ fontFamily: "Segoe UI, sans-serif", padding: "2rem", maxWidth: "900px", margin: "0 auto" }}>
      <h1>Simple Node.js + React App</h1>
      <p>{message}</p>
      {stackHint && <p>{stackHint}</p>}
    </main>
  );
}

export default App;