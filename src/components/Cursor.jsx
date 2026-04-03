import { useCustomCursor } from '../hooks/useCustomCursor';

export default function Cursor() {
    const { dotRef, ringRef } = useCustomCursor();
    return (
        <>
            <div className="cursor" ref={dotRef} />
            <div className="cursor-ring" ref={ringRef} />
        </>
    );
}
