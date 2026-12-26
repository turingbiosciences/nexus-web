import { render, screen } from '@testing-library/react';
import { FailedModelsNotice } from '../failed-models-notice';

describe('FailedModelsNotice', () => {
  it('names each model that produced no result, with its error', () => {
    render(
      <FailedModelsNotice
        failedModels={{
          random_forest:
            "TypeError: unexpected keyword argument 'features_val'",
          lightgbm: 'TypeError: boom',
        }}
      />
    );

    expect(screen.getByText('2 models did not finish')).toBeInTheDocument();
    expect(screen.getByText('random_forest')).toBeInTheDocument();
    expect(screen.getByText('lightgbm')).toBeInTheDocument();
    expect(screen.getByText(/features_val/)).toBeInTheDocument();
  });

  it('uses the singular for one model', () => {
    render(
      <FailedModelsNotice failedModels={{ catboost: 'ValueError: no' }} />
    );

    expect(screen.getByText('1 model did not finish')).toBeInTheDocument();
  });

  it('says nothing when every model finished', () => {
    const { container } = render(<FailedModelsNotice failedModels={{}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('says nothing for a run that predates the field', () => {
    const { container } = render(<FailedModelsNotice />);
    expect(container).toBeEmptyDOMElement();
  });
});
