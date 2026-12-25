export const MAX_COMPARE = 3;

export interface ComparisonState {
  selectedCodes: string[];
  notice: string | null;
}

export type ComparisonAction =
  | { type: 'ADD'; code: string }
  | { type: 'REMOVE'; code: string }
  | { type: 'TOGGLE'; code: string }
  | { type: 'SET_ALL'; codes: string[] }
  | { type: 'CLEAR' }
  | { type: 'DISMISS_NOTICE' };

export const initialComparisonState: ComparisonState = {
  selectedCodes: [],
  notice: null,
};

export function comparisonReducer(
  state: ComparisonState,
  action: ComparisonAction,
): ComparisonState {
  switch (action.type) {
    case 'ADD': {
      const code = action.code.toUpperCase();
      if (state.selectedCodes.includes(code)) {
        return { ...state, notice: `${code} is already in your comparison.` };
      }
      if (state.selectedCodes.length >= MAX_COMPARE) {
        return {
          ...state,
          notice: `You can compare up to ${MAX_COMPARE} countries at once. Remove one first.`,
        };
      }
      return {
        selectedCodes: [...state.selectedCodes, code],
        notice: null,
      };
    }

    case 'REMOVE': {
      const code = action.code.toUpperCase();
      return {
        selectedCodes: state.selectedCodes.filter((item) => item !== code),
        notice: null,
      };
    }

    case 'TOGGLE': {
      const code = action.code.toUpperCase();
      if (state.selectedCodes.includes(code)) {
        return {
          selectedCodes: state.selectedCodes.filter((item) => item !== code),
          notice: null,
        };
      }
      if (state.selectedCodes.length >= MAX_COMPARE) {
        return {
          ...state,
          notice: `Maximum of ${MAX_COMPARE} countries reached. Remove one to add ${code}.`,
        };
      }
      return {
        selectedCodes: [...state.selectedCodes, code],
        notice: null,
      };
    }

    case 'SET_ALL': {
      const unique = Array.from(new Set(action.codes.map((c) => c.toUpperCase()))).slice(
        0,
        MAX_COMPARE,
      );
      return {
        selectedCodes: unique,
        notice: null,
      };
    }

    case 'CLEAR':
      return { selectedCodes: [], notice: null };

    case 'DISMISS_NOTICE':
      return { ...state, notice: null };

    default:
      return state;
  }
}