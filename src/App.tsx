import './App.css';

function App() {
  return (
    <div style={{ padding: '20px', maxWidth: '400px', margin: '0 auto', fontFamily: 'sans-serif', textAlign: 'center' }}>
      <h2>Smart Gmail Unsubscriber</h2>
      <p style={{ color: '#666' }}>
        This extension operates locally. Please ensure the local backend server is running on port 3000.
      </p>
    </div>
  );
}

export default App;
