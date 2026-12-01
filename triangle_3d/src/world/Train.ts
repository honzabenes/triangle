export interface Train {
	readonly id: number;
	readonly trackX: number;
	readonly direction: 1 | -1;
	warningLeft: number;
	head: number;
}
