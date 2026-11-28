import { registerSW } from 'virtual:pwa-register';
import { render } from 'preact';
import { App } from './app/App';
import './styles.css';

registerSW({ immediate: true });

const root = document.getElementById('app');
if (!root) throw new Error('Elemento #app não encontrado');
render(<App />, root);
