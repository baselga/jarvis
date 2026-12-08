import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SearchBox } from './search-box';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function type(text: string) {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar' }), {
    target: { value: text },
  });
}

describe('SearchBox', () => {
  it('manda la búsqueda 300 ms después de la última tecla', () => {
    const onSearch = vi.fn();
    render(<SearchBox value={undefined} onSearch={onSearch} />);
    type('as');
    act(() => {
      vi.advanceTimersByTime(200);
    });
    type('asi');
    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(onSearch).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('asi');
  });

  it('el eco tardío de lo mandado no pisa lo escrito después', () => {
    const onSearch = vi.fn();
    const { rerender } = render(<SearchBox value={undefined} onSearch={onSearch} />);
    type('asi');
    act(() => {
      vi.advanceTimersByTime(300);
    });
    // La URL aún no trae «asi» (el loader está pidiendo) y se sigue escribiendo.
    type('asim');
    rerender(<SearchBox value="asi" onSearch={onSearch} />);
    expect(screen.getByRole('searchbox')).toHaveValue('asim');
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onSearch).toHaveBeenLastCalledWith('asim');
  });

  it('un cambio de fuera («quitar búsqueda») pone el texto al día', () => {
    const onSearch = vi.fn();
    const { rerender } = render(<SearchBox value={undefined} onSearch={onSearch} />);
    type('asi');
    act(() => {
      vi.advanceTimersByTime(300);
    });
    rerender(<SearchBox value="asi" onSearch={onSearch} />);
    rerender(<SearchBox value={undefined} onSearch={onSearch} />);
    expect(screen.getByRole('searchbox')).toHaveValue('');
    rerender(<SearchBox value="tolkien" onSearch={onSearch} />);
    expect(screen.getByRole('searchbox')).toHaveValue('tolkien');
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it('si ese mismo q vuelve de fuera tras el eco, pone el texto al día', () => {
    const onSearch = vi.fn();
    const { rerender } = render(<SearchBox value={undefined} onSearch={onSearch} />);
    type('zzz');
    act(() => {
      vi.advanceTimersByTime(300);
    });
    rerender(<SearchBox value="zzz" onSearch={onSearch} />);
    // «Quitar búsqueda» y luego «atrás»: la URL vuelve a traer «zzz».
    rerender(<SearchBox value={undefined} onSearch={onSearch} />);
    rerender(<SearchBox value="zzz" onSearch={onSearch} />);
    expect(screen.getByRole('searchbox')).toHaveValue('zzz');
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onSearch).toHaveBeenCalledExactlyOnceWith('zzz');
  });
});
