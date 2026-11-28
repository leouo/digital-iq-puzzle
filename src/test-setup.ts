import { cleanup } from '@testing-library/preact';
import { afterEach } from 'vitest';

// Desmonta os componentes renderizados entre os testes (o Vitest roda sem globals).
afterEach(() => cleanup());
