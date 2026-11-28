//Resume una lista de pedidos para los historiales de empleados y compañías:
//cuántos hay, cuánto se facturó (sin contar los cancelados) y cuántos hay en cada estado
type PedidoResumible = { estado: string; total: unknown };

export const resumirPedidos = (pedidos: PedidoResumible[]) => {
  const por_estado: Record<string, number> = {};
  let total_facturado = 0;

  for (const pedido of pedidos) {
    por_estado[pedido.estado] = (por_estado[pedido.estado] ?? 0) + 1;
    if (pedido.estado !== 'Cancelado') {
      total_facturado += Number(pedido.total); // total es Decimal: se convierte a número para sumar
    }
  }

  return {
    cantidad_pedidos: pedidos.length,
    total_facturado: Math.round(total_facturado * 100) / 100,
    por_estado
  };
};
