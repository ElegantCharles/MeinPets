const almacen = new Map<string, string>();

export async function setItemAsync(clave: string, valor: string): Promise<void> {
  almacen.set(clave, valor);
}

export async function getItemAsync(clave: string): Promise<string | null> {
  return almacen.get(clave) ?? null;
}

export async function deleteItemAsync(clave: string): Promise<void> {
  almacen.delete(clave);
}
