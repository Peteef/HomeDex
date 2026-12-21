import { AvatarFace } from './AvatarFace.tsx';

export interface SmallAvatarProps {
  name: string;
  art: string | null;
}

export const SmallAvatar = ({ name, art }: SmallAvatarProps) => (
  <AvatarFace name={name} art={art} className="size-11 text-lg" />
);
