import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { RunModelModal } from '../run-model-modal';
import { RunPrefill } from '@/types/run';
import {
  createSuccessQueryReturn,
  createLoadingQueryReturn,
} from '@/lib/test-mocks';

// Mock the useDatasets hook
jest.mock('@/lib/queries/datasets', () => ({
  useDatasets: jest.fn(),
}));

// Mock the Modal component
jest.mock('@/components/ui/modal', () => ({
  Modal: ({
    isOpen,
    onClose: _onClose,
    title,
    children,
  }: {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
  }) =>
    isOpen ? (
      <div data-testid="modal" role="dialog">
        <h2>{title}</h2>
        {children}
      </div>
    ) : null,
}));

import { useDatasets } from '@/lib/queries/datasets';

const mockUseDatasets = useDatasets as jest.MockedFunction<typeof useDatasets>;

describe('RunModelModal', () => {
  const mockOnClose = jest.fn();
  const mockOnConfirm = jest.fn();
  const mockDatasets = [
    {
      id: 'ds-1',
      filename: 'data1.csv',
      size: 1024 * 1024 * 2, // 2 MB
      uploadedAt: new Date('2024-01-15'),
    },
    {
      id: 'ds-2',
      filename: 'data2.csv',
      size: 1024 * 1024 * 5, // 5 MB
      uploadedAt: new Date('2024-01-10'),
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseDatasets.mockReturnValue(
      createSuccessQueryReturn(mockDatasets) as unknown as ReturnType<
        typeof useDatasets
      >
    );
  });

  describe('Rendering', () => {
    it('renders nothing when isOpen is false', () => {
      const { container } = render(
        <RunModelModal
          isOpen={false}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      expect(container.firstChild).toBeNull();
    });

    it('renders modal content when isOpen is true', () => {
      render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      expect(screen.getByText('Start ML Training')).toBeInTheDocument();
      expect(screen.getByLabelText('Select Dataset')).toBeInTheDocument();
      expect(screen.getByLabelText('Target Column')).toBeInTheDocument();
      expect(
        screen.getByLabelText('Exclude Columns (Optional)')
      ).toBeInTheDocument();
    });

    it('renders dataset options', () => {
      render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      expect(screen.getByText(/data1.csv/)).toBeInTheDocument();
      expect(screen.getByText(/data2.csv/)).toBeInTheDocument();
    });
  });

  describe('Loading State', () => {
    it('shows loading spinner when datasets are loading', () => {
      mockUseDatasets.mockReturnValue(
        createLoadingQueryReturn() as unknown as ReturnType<typeof useDatasets>
      );

      const { container } = render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      expect(container.querySelector('.animate-spin')).toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    it('shows message when no datasets available', () => {
      mockUseDatasets.mockReturnValue(
        createSuccessQueryReturn([]) as unknown as ReturnType<
          typeof useDatasets
        >
      );

      render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      expect(
        screen.getByText(/No datasets available. Please upload a dataset first/)
      ).toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('calls onClose when Cancel button is clicked', () => {
      render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it('disables Confirm button when no dataset is selected', () => {
      render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      expect(screen.getByRole('button', { name: /confirm/i })).toBeDisabled();
    });

    it('disables Confirm button when no target column is entered', () => {
      render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      // Select a dataset
      fireEvent.change(screen.getByLabelText('Select Dataset'), {
        target: { value: 'ds-1' },
      });

      // Confirm should still be disabled without target column
      expect(screen.getByRole('button', { name: /confirm/i })).toBeDisabled();
    });

    it('enables Confirm button when dataset and target column are provided', () => {
      render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      // Select a dataset
      fireEvent.change(screen.getByLabelText('Select Dataset'), {
        target: { value: 'ds-1' },
      });

      // Enter target column
      fireEvent.change(screen.getByLabelText('Target Column'), {
        target: { value: 'outcome' },
      });

      expect(
        screen.getByRole('button', { name: /confirm/i })
      ).not.toBeDisabled();
    });

    it('calls onConfirm with correct parameters when Confirm is clicked', () => {
      render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      // Select a dataset
      fireEvent.change(screen.getByLabelText('Select Dataset'), {
        target: { value: 'ds-1' },
      });

      // Enter target column
      fireEvent.change(screen.getByLabelText('Target Column'), {
        target: { value: 'outcome' },
      });

      // Enter exclude columns
      fireEvent.change(screen.getByLabelText('Exclude Columns (Optional)'), {
        target: { value: 'id, timestamp' },
      });

      // Click confirm
      fireEvent.click(screen.getByRole('button', { name: /confirm/i }));

      expect(mockOnConfirm).toHaveBeenCalledWith({
        datasetId: 'ds-1',
        targetColumn: 'outcome',
        excludeColumns: ['id', 'timestamp'],
        excludeRows: [],
        earlyStop: false,
        enableParsimonious: true,
      });
      expect(mockOnClose).toHaveBeenCalled();
    });

    it('defaults the parsimonious re-run toggle to on', () => {
      render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      expect(
        screen.getByRole('checkbox', { name: /parsimonious re-run/i })
      ).toBeChecked();
    });

    it('passes the parsimonious flag as false when the toggle is cleared', () => {
      render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      fireEvent.change(screen.getByLabelText('Select Dataset'), {
        target: { value: 'ds-1' },
      });
      fireEvent.change(screen.getByLabelText('Target Column'), {
        target: { value: 'outcome' },
      });

      fireEvent.click(
        screen.getByRole('checkbox', { name: /parsimonious re-run/i })
      );

      fireEvent.click(screen.getByRole('button', { name: /confirm/i }));

      expect(mockOnConfirm).toHaveBeenCalledWith(
        expect.objectContaining({ enableParsimonious: false })
      );
    });

    it('resets the parsimonious toggle back to on when reopened', () => {
      const { rerender } = render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      fireEvent.click(
        screen.getByRole('checkbox', { name: /parsimonious re-run/i })
      );
      expect(
        screen.getByRole('checkbox', { name: /parsimonious re-run/i })
      ).not.toBeChecked();

      rerender(
        <RunModelModal
          isOpen={false}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );
      rerender(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      expect(
        screen.getByRole('checkbox', { name: /parsimonious re-run/i })
      ).toBeChecked();
    });

    it('disables target and exclude inputs when no dataset is selected', () => {
      render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      expect(screen.getByLabelText('Target Column')).toBeDisabled();
      expect(
        screen.getByLabelText('Exclude Columns (Optional)')
      ).toBeDisabled();
    });

    it('enables target and exclude inputs when dataset is selected', () => {
      render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
        />
      );

      // Select a dataset
      fireEvent.change(screen.getByLabelText('Select Dataset'), {
        target: { value: 'ds-1' },
      });

      expect(screen.getByLabelText('Target Column')).not.toBeDisabled();
      expect(
        screen.getByLabelText('Exclude Columns (Optional)')
      ).not.toBeDisabled();
    });
  });

  describe('Starting from an earlier run', () => {
    const settings = {
      fileId: 'ds-2',
      filename: 'data2.csv',
      targetColumn: 'outcome',
      excludeColumns: ['id', 'site'],
      excludeRows: [4],
      earlyStop: true,
      enableParsimonious: false,
    };

    function renderWith(
      changes: Partial<RunPrefill['settings']> = {},
      isRerun = true
    ) {
      render(
        <RunModelModal
          isOpen={true}
          onClose={mockOnClose}
          projectId="proj-1"
          onConfirm={mockOnConfirm}
          prefill={{
            settings: { ...settings, ...changes },
            isRerun,
            source: 'From an earlier run.',
          }}
        />
      );
    }

    it('repeats every setting of the run', () => {
      renderWith();

      expect(screen.getByText('From an earlier run.')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Start re-run' }));

      expect(mockOnConfirm).toHaveBeenCalledWith({
        datasetId: 'ds-2',
        targetColumn: 'outcome',
        excludeColumns: ['id', 'site'],
        excludeRows: [4],
        earlyStop: true,
        enableParsimonious: false,
      });
    });

    it('drops excluded rows when another dataset is chosen', () => {
      renderWith();

      fireEvent.change(screen.getByLabelText('Select Dataset'), {
        target: { value: 'ds-1' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Start re-run' }));

      expect(mockOnConfirm).toHaveBeenCalledWith(
        expect.objectContaining({ datasetId: 'ds-1', excludeRows: [] })
      );
    });

    it('asks for another dataset when the old one was deleted', () => {
      renderWith({ fileId: 'gone', filename: null });

      expect(screen.getByText(/has been deleted/)).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Start re-run' })
      ).toBeDisabled();
    });

    it('says when a run did not save all of its settings', () => {
      renderWith({ earlyStop: null, enableParsimonious: null });

      expect(screen.getByText(/check those two below/)).toBeInTheDocument();
      expect(
        screen.getByRole('checkbox', { name: /quick test/i })
      ).not.toBeChecked();
      expect(
        screen.getByRole('checkbox', { name: /parsimonious re-run/i })
      ).toBeChecked();
    });

    it('leaves the dataset to choose for a new run', () => {
      renderWith({}, false);

      expect(screen.getByLabelText('Select Dataset')).toHaveValue('');
      expect(screen.getByLabelText('Target Column')).toHaveValue('outcome');
      expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled();
    });
  });
});
