import { configureStore, createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import api, { errMsg } from './api';

const saved = () => { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } };

export const login = createAsyncThunk('auth/login', async (creds, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/auth/login', creds);
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    localStorage.setItem('user', JSON.stringify(data.user));
    return data.user;
  } catch (e) { return rejectWithValue(errMsg(e)); }
});
export const logout = createAsyncThunk('auth/logout', async () => {
  try { await api.post('/auth/logout', { refreshToken: localStorage.getItem('refreshToken') }); } catch { /* ignore */ }
  localStorage.clear();
});
const auth = createSlice({
  name: 'auth',
  initialState: { user: saved(), status: 'idle', error: null },
  reducers: {},
  extraReducers: (b) => {
    b.addCase(login.pending, (s) => { s.status = 'loading'; s.error = null; })
      .addCase(login.fulfilled, (s, a) => { s.status = 'idle'; s.user = a.payload; })
      .addCase(login.rejected, (s, a) => { s.status = 'idle'; s.error = a.payload; })
      .addCase(logout.fulfilled, (s) => { s.user = null; });
  },
});
export const store = configureStore({ reducer: { auth: auth.reducer } });
