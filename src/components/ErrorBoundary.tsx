import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  label?: string
}

interface State {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Deu ruim na renderização da tela.',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[ErrorBoundary${this.props.label ? `:${this.props.label}` : ''}]`, error, info)
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-8 max-w-lg rounded-2xl border border-red-800/80 bg-[#120c14] p-6 text-center text-[#e8dfd0]">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-red-400">
            Segura a chapa
          </p>
          <h2 className="mt-2 font-serif text-xl font-black uppercase">
            A tela deu uma engasgada
          </h2>
          <p className="mt-2 text-xs text-neutral-400">
            Se o tradutor automático estiver ligado, desativa ele pra esse site.
          </p>
          <p className="mt-2 rounded-lg bg-black/60 p-2 font-mono text-[11px] text-red-300">
            {this.state.message}
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={this.handleReset}
              className="rounded-xl border border-red-700 bg-red-950/80 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-900"
            >
              Tentar de novo
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl border border-neutral-700 bg-[#09070a] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-neutral-200 hover:border-neutral-500"
            >
              Recarregar página
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}