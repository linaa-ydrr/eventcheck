import { Component } from 'react';

/** Dernier filet : une erreur d'affichage montre ce message, jamais un écran blanc. */
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error(error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-start justify-center gap-4 p-6">
        <h1 className="text-3xl">Cette page n’a pas pu s’afficher</h1>
        <p>Rechargez la page. Vos billets et vos événements sont enregistrés.</p>
        <button
          type="button"
          onClick={() => window.location.assign('/')}
          className="min-h-11 rounded-lg bg-brand px-4 font-semibold text-white"
        >
          Revenir à l’accueil
        </button>
      </main>
    );
  }
}
