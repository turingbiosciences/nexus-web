import { resultFileUrl } from '../result-files';

describe('resultFileUrl', () => {
  it('points at our own API, whatever address is stored', () => {
    expect(
      resultFileUrl(
        'p1',
        'https://nyc3.digitaloceanspaces.com/bucket/projects/p1/j1_cart.svg'
      )
    ).toBe('/api/turing/projects/p1/result-files/j1_cart.svg');
  });

  it('keeps unusual names intact', () => {
    expect(resultFileUrl('p1', 'https://x/projects/p1/j1_β_analysis.png')).toBe(
      '/api/turing/projects/p1/result-files/j1_%CE%B2_analysis.png'
    );
  });

  it.each([null, undefined, '', 'https://x/'])(
    'gives nothing when there is no file (%p)',
    (stored) => {
      expect(resultFileUrl('p1', stored)).toBeUndefined();
    }
  );
});
