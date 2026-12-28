// Arranque leve. Numa primeira visita, os estilos e os rostos da abertura passam à frente:
// o resto da página só é pedido depois da primeira imagem, para não lhes tirar a rede.
const root = document.documentElement;
let asked = false;
const load = () => {
	if (asked) return;
	asked = true;
	import('./main').catch((err) => {
		// Sem o script, mostra-se a página normal em vez de ficar no ecrã dos rostos.
		console.error(err);
		root.classList.remove('story-boot', 'case-boot');
	});
};

if (root.matches('.story-boot:not(.quick, .case-boot, .lang-swap)')) {
	requestAnimationFrame(() => setTimeout(load));
	// Num separador em segundo plano não há imagens: pede-se na mesma.
	setTimeout(load, 500);
} else load();
