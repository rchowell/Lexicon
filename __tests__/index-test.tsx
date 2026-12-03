import { act, fireEvent, render, screen } from '@testing-library/react-native';

import HomeScreen from '@/app/index';

const mockGetFirst = jest.fn();

jest.mock('expo-sqlite', () => ({
  useSQLiteContext: () => ({ getFirstAsync: mockGetFirst }),
}));

const input = () => screen.getByLabelText('Word');

async function check(word: string) {
  await fireEvent.changeText(input(), word);
  await fireEvent(input(), 'submitEditing');
}

describe('word checker', () => {
  beforeEach(async () => {
    mockGetFirst.mockReset();
    await render(<HomeScreen />);
  });

  it('shows the verdict and definition of a valid word', async () => {
    mockGetFirst.mockResolvedValue({ word: 'QI', definition: 'QI (n)\nthe vital force' });
    await check('q i1');
    expect(mockGetFirst).toHaveBeenCalledWith(expect.any(String), 'QI');
    expect(await screen.findByText('VALID')).toBeTruthy();
    expect(screen.getByText('QI (n)\nthe vital force')).toBeTruthy();
  });

  it('rejects an unknown word', async () => {
    mockGetFirst.mockResolvedValue(null);
    await check('QZX');
    expect(await screen.findByText('INVALID')).toBeTruthy();
  });

  it('clears the verdict when the word is edited', async () => {
    mockGetFirst.mockResolvedValue(null);
    await check('QZX');
    await screen.findByText('INVALID');
    await fireEvent.changeText(input(), 'QZ');
    expect(screen.queryByText('INVALID')).toBeNull();
  });

  it('clears the word and verdict with the clear button', async () => {
    expect(screen.queryByLabelText('Clear')).toBeNull();
    mockGetFirst.mockResolvedValue(null);
    await check('QZX');
    await screen.findByText('INVALID');
    await fireEvent.press(screen.getByLabelText('Clear'));
    expect(input().props.value).toBe('');
    expect(screen.queryByText('INVALID')).toBeNull();
    expect(screen.queryByLabelText('Clear')).toBeNull();
  });

  it('ignores an empty submit', async () => {
    await check('');
    expect(mockGetFirst).not.toHaveBeenCalled();
  });

  it('does not call a word invalid when the lookup fails', async () => {
    mockGetFirst.mockRejectedValue(new Error('disk'));
    await check('QI');
    expect(await screen.findByText("Couldn't check that word")).toBeTruthy();
    expect(screen.queryByText('INVALID')).toBeNull();
  });

  it('keeps the newer verdict when an older lookup finishes last', async () => {
    let resolveOld: (entry: null) => void = () => {};
    mockGetFirst.mockReturnValueOnce(new Promise((resolve) => (resolveOld = resolve)));
    await fireEvent.changeText(input(), 'QZX');
    // Not awaited: fireEvent waits for the handler, which is still looking up the word.
    const oldCheck = fireEvent(input(), 'submitEditing');

    mockGetFirst.mockResolvedValueOnce({ word: 'QI', definition: 'QI (n)' });
    await fireEvent.changeText(input(), 'QI');
    expect(screen.queryByText('INVALID')).toBeNull();
    const newCheck = fireEvent(input(), 'submitEditing');

    await act(async () => resolveOld(null));
    await Promise.all([oldCheck, newCheck]);
    expect(await screen.findByText('VALID')).toBeTruthy();
    expect(screen.queryByText('INVALID')).toBeNull();
  });
});
