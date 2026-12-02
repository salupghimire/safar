// Default playlists (one per language). Users can also add their own with "+ Add playlist".
export const defaultPlaylists = {
 Nepali: 'PLfJBvoNea3pHpAePC9ECqR4OmC6HlRXWU',
 Hindi: 'PL0CaUqi81mPlQeSCgy5wvNHLRkHV0ZkLe',
 Bhojpuri: 'PLBEA33fZZwSSA6gaheeQLRkAhg6OPT-p0',
 Punjabi: 'PLfrY3KUR9v8bwnzKEhFDEMeLUaANtKVkG',
 English: 'PL735nzlwLB47cmb2kjt-lJXPYU9fZS6Ru' }
export const emptyLists = { Nepali: [], Hindi: [], Punjabi: [], Bhojpuri: [], English: [] }
export const parsePlaylist = (s) => { const m = String(s).match(/[?&]list=([\w-]+)/); return m ? m[1] : /^(PL|OL|UU|FL|RD)[\w-]{10,}$/.test(String(s).trim()) ? String(s).trim() : '' }
