import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authService } from '../services/authService';
import { getErrorMessage } from '../services/api';

const storedToken = localStorage.getItem('hs_token');

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const res = await authService.getMe();
      return res.data;
    } catch (err) {
      localStorage.removeItem('hs_token');
      return rejectWithValue(getErrorMessage(err, 'Session expired'));
    }
  }
);

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (credentials, { rejectWithValue }) => {
    try {
      const res = await authService.login(credentials);
      localStorage.setItem('hs_token', res.data.token);
      return res.data;
    } catch (err) {
      return rejectWithValue({
        message: getErrorMessage(err, 'Invalid credentials'),
        code: err.response?.data?.code || null,
      });
    }
  }
);

export const reactivateUser = createAsyncThunk(
  'auth/reactivateUser',
  async (credentials, { rejectWithValue }) => {
    try {
      const res = await authService.reactivate(credentials);
      localStorage.setItem('hs_token', res.data.token);
      return res.data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, 'Unable to reactivate account'));
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await authService.register(payload);
      localStorage.setItem('hs_token', res.data.token);
      return res.data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, 'Registration failed'));
    }
  }
);

const initialState = {
  user: null,
  company: null,
  candidateProfile: null,
  token: storedToken || null,
  initializing: Boolean(storedToken),
  loading: false,
  reactivating: false,
  deactivatedAccount: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      localStorage.removeItem('hs_token');
      state.user = null;
      state.company = null;
      state.candidateProfile = null;
      state.token = null;
      state.error = null;
      state.deactivatedAccount = false;
      state.reactivating = false;
    },
    clearAuthError: (state) => {
      state.error = null;
      state.deactivatedAccount = false;
    },
    setCompanyState: (state, action) => {
      state.company = action.payload;
    },
    setCandidateProfileState: (state, action) => {
      state.candidateProfile = action.payload;
    },
    setUserState: (state, action) => {
      state.user = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.initializing = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.initializing = false;
        state.user = action.payload.user;
        state.company = action.payload.company || null;
        state.candidateProfile = action.payload.candidateProfile || null;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.initializing = false;
        state.user = null;
        state.company = null;
        state.candidateProfile = null;
        state.token = null;
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.deactivatedAccount = false;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.deactivatedAccount = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.company = action.payload.company || null;
        state.candidateProfile = action.payload.candidateProfile || null;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error =
          typeof action.payload === 'string'
            ? action.payload
            : action.payload?.message || 'Invalid credentials';
        state.deactivatedAccount = action.payload?.code === 'ACCOUNT_DEACTIVATED';
      })
      .addCase(reactivateUser.pending, (state) => {
        state.reactivating = true;
        state.error = null;
      })
      .addCase(reactivateUser.fulfilled, (state, action) => {
        state.reactivating = false;
        state.deactivatedAccount = false;
        state.initializing = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.company = action.payload.company || null;
        state.candidateProfile = action.payload.candidateProfile || null;
      })
      .addCase(reactivateUser.rejected, (state, action) => {
        state.reactivating = false;
        state.error = action.payload;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.deactivatedAccount = false;
        state.token = action.payload.token;
        state.user = action.payload.user;
        state.company = action.payload.company || null;
        state.candidateProfile = action.payload.candidateProfile || null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {
  logout,
  clearAuthError,
  setCompanyState,
  setCandidateProfileState,
  setUserState,
} = authSlice.actions;

export default authSlice.reducer;
