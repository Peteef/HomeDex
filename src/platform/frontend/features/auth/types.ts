export interface CurrentUser {
  id: number;
  username: string;
}

export interface SignInAccount {
  username: string;
  partnerSlot: number | null;
}

export interface Credentials {
  username: string;
  password: string;
}
