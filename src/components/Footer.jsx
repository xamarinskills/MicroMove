export default function Footer() {
    return (
        <footer>
            <div className="footer-logo" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <img src="/favicon-32x32.png" alt="MicroMove" style={{ width: '22px', height: '22px', borderRadius: '6px', objectFit: 'cover' }} />
                <span>Micro<span>Move</span></span>
            </div>
            <div className="footer-copy">© {new Date().getFullYear()} MicroMove. Built for desk warriors everywhere.</div>
        </footer>
    );
}
