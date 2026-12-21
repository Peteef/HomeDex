import { AvatarFace } from './AvatarFace.tsx';

export interface AvatarProps {
  name: string;
  art: string | null;
}

export const Avatar = ({ name, art }: AvatarProps) => (
  <AvatarFace name={name} art={art} className="size-16 text-3xl" />
);
