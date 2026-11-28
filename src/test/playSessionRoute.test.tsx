import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter, Link } from 'react-router-dom';
import PlaySessionRoute from '@/components/PlaySessionRoute';

vi.mock('@/pages/PlaySession', () => ({
  default: function FakeSession() {
    const [cardsPlayed, setCardsPlayed] = useState(0);
    return <>
      <output aria-label="Cards played">{cardsPlayed}</output>
      <button onClick={() => setCardsPlayed(n => n + 1)}>Answer</button>
      <Link to="/play?decks=__compilation__&age=7-9&mode=quiz">Replay</Link>
      <Link to="/play?decks=__compilation__&age=teens&mode=discussion">Next session</Link>
    </>;
  },
}));

describe('play session navigation', () => {
  it.each(['Replay', 'Next session'])('starts %s with zero cards played', label => {
    render(<MemoryRouter initialEntries={['/play?decks=__compilation__&age=7-9&mode=quiz']}>
      <PlaySessionRoute />
    </MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Answer' }));
    expect(screen.getByLabelText('Cards played')).toHaveTextContent('1');
    fireEvent.click(screen.getByRole('link', { name: label }));
    expect(screen.getByLabelText('Cards played')).toHaveTextContent('0');
  });
});